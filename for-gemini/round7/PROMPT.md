Round 7: an "Ultra" quality setting for a high-end PC (three.js gallery, Sky City at 18 km, ?island=1)

Context: same project as your rounds 3-6. Your round 6 (Earth shader + raymarched cloud deck) is installed.
The owner preferred your round-6 swirling cloud deck over the 6b puffy one, so the round-6 path (CLOUDS_V6) is
the default again, with a small tweak by me: slabH 1600 -> 2300, steps 10/7/5 -> 16/11/7, darker cloud bases.
(?clouds=puff still selects 6b.) Attached: current 10-core.js (quality tiers: TIERS, Q, setQuality, the
quality menu), 00-head.html (the menu buttons), 30-lobby.js, 11-clouds.js, 31-world.js.

The owner has an AMD Radeon RX 9080 XT (a top-end GPU) and wants it pushed. Please add a fourth tier, "ultra",
above "high". Ultra is never chosen by "auto"; it's picked in the settings menu (add an "Ultra" button next to
Low / Medium / High / Auto, remembered like the others) or forced with ?quality=ultra in the URL.
Low / medium / high must look and perform exactly as they do now.

What ultra should do (spend the GPU where it shows most):
1. The cloud deck (round-6 style, keep its swirling look): far more volume and detail - more raymarch steps,
   finer detail noise, more sun-shadow taps, taller/billowier shapes with proper shaded undersides and bright
   tops, no streaks, softer and more detailed edges, visible further toward the horizon.
2. The Earth from 18 km: sharper fine detail (fields, roads, rivers, towns, mountain relief) straight below
   and within ~40 km, better water (sun glint, coastline surf), and more distant detail before the haze.
3. Takram volumetric clouds (11-clouds.js) at lower altitudes: their highest quality settings.
4. General: full-resolution rendering (device pixel ratio up to 2), larger and sharper shadow maps, higher
   anisotropic filtering, better ambient occlusion / post settings, more rooms kept loaded (Q.keep), longer
   draw distances, denser trees and grass where those are tied to Q.density.
Make sure nothing breaks if Q.density goes above 1 (some code may assume 1 is the maximum).

How to reply (important, the files are big):
- Do NOT send whole files. Send only the changes, as SEARCH/REPLACE blocks, one per change:

  FILE: 10-core.js
  <<<<<<< SEARCH
  (exact lines copied from the attached file, enough to be unique)
  =======
  (the new lines)
  >>>>>>> REPLACE

- The SEARCH text must match the attached file exactly (same indentation), so it can be applied by a script.
- GLSL: every #include / #define must start on its own line.
- Keep comments short. End with a short summary of what ultra changes, then the line END OF ROUND 7.
