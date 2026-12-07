Round 22: a REAL night sky - the actual Milky Way and real stars, turning slowly with the sky

three.js 0.187, ES modules. Attached below my message: `excerpt.js` = the parts of our code that matter (sun path,
sky uniforms, the current star/Milky Way block of the sky fragment shader, the sky sphere, the per-frame update).
Answer with SEARCH/REPLACE blocks against those exact lines (format below) plus any NEW file as
`FILE: <name> (NEW)` + one code block. Keep the reply short: no full files of ours. End with END OF ROUND 22.

## What the owner wants
"Right now it's just twinkling stars. I want something that really transfixes your eye but is realistic - the
Milky Way up there, slowly turning." The player is in a glass-domed sky city at ~18 km altitude (alt uniform ~18000),
so the sky above is near-space: dark, crisp, and at night the Milky Way should be stunning - like long-exposure
photos taken from a mountain top, but believable, not neon.

## Real data we will provide (already converted by us)
1. `tex/sky/milkyway_4k.jpg` - NASA SVS Deep Star Maps 2020 "milkyway" map (diffuse Milky Way + faint stars, BRIGHT
   stars removed), 4096x2048 plate carree, CELESTIAL J2000 coordinates: the image CENTRE is RA 0h, RA INCREASES TO
   THE LEFT, top = Dec +90. sRGB, tone-mapped by us (so decode to linear in the shader, then scale).
2. `tex/sky/stars.json` - bright point stars, ~9,000 (Yale Bright Star Catalogue, mag <= 6.5):
   `[[raDeg, decDeg, vmag, bv], ...]`.
Credit line to show in the settings/about text: "Milky Way: NASA/Goddard SVS, Gaia DR2: ESA/Gaia/DPAC; stars: Yale
Bright Star Catalogue".

## The sky's orientation (must match OUR sun)
Our sun moves on a fixed great circle (sunAt in the excerpt): rises at +x, noon direction (0, cos 0.62, -sin 0.62).
So the celestial POLE is P = normalize(0, sin 0.62, cos 0.62) (about 35.5 deg up, toward +z). Build one rotation
matrix `celestial -> world` each frame:
- celestial axis = P; local sidereal angle = hour angle of the sun + a fixed DATE offset, so the stars turn ONCE per
  game day (24 game hours), around P, in the same sense as the sun.
- Pick the date offset (expose it as a constant `SKY_DATE_DEG`) so that at 22:00-01:00 game time the summer Milky Way
  is up: Cygnus / the Summer Triangle high overhead and the bright galactic centre (Sagittarius, RA ~17h45m,
  Dec -29 deg) lower toward the horizon opposite the pole. Then over the night it really rotates and sets - realistic.
Put this in a tiny helper (NEW file `sky-stars.js` is fine) exporting `celestialMatrix(tod)` used by both the shader
uniform and the point-star layer.

## What to build
1. Milky Way map in the sky shader: replace the procedural band (mw / band / dust / lanes and the 620 hash stars)
   with a sample of the map using the rotated direction (direction -> RA/Dec -> uv with the conventions above).
   Brightness: subtle at ground-like altitudes, strong in the stratosphere (use the existing `space`/alt), always
   scaled by night darkness (stars uniform), cloud cover (coverUp), the MOON (dimmer when moonVis is high) and
   extinction near the horizon (fade + slight reddening in the last ~8 deg). Gentle contrast curve so the dust lanes
   (Great Rift) read clearly; no colour tinting.
2. Point stars from stars.json as a THREE.Points layer drawn right after the sky sphere (same renderOrder band,
   depthWrite false, depthTest so the city hides them, frustumCulled false, follows the camera like the sky sphere,
   radius ~99). Size and brightness from magnitude (brightest few stars a touch bigger with a tiny soft glow, faint
   ones 1 px), colour from B-V (blue-white ... orange-red, real star colours). Same fade factors as the map.
   Point size must look the same at 1080p and 4K (use renderer pixel ratio).
3. REMOVE the old hash stars, the pink/hue-shifting star tint, and the global twinkle wave. Realism: above ~12 km
   stars do NOT twinkle at all (no turbulent air above). Below that, only a very slight scintillation for stars low
   near the horizon.
4. Thin AIRGLOW: a faint greenish (557.7 nm, ~#5f8f58 at very low intensity) band hugging the true horizon/limb at
   night, visible mostly from high altitude. Very subtle.
5. Meteors: keep them but realistic: rare (about one every 1-3 minutes), short, thin, white-yellow, no colour.
6. Keep everything else in the sky shader untouched (sun, moon, clouds, aurora, rainbow, limb).
7. Performance: one texture sample per pixel for the map; the 9k points are trivial. Mipmaps + anisotropy on the map.
   If the texture or JSON fails to load, fall back silently to a dark sky with no stars (never throw).

## Format for edits to our code
```
FILE: 31-world.js
<<<<<<< SEARCH
(exact lines copied from the excerpt)
=======
(replacement)
>>>>>>> REPLACE
```
One block per change; SEARCH text must match the excerpt exactly (keep the indentation).
