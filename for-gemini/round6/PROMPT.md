Round 6: finish the Earth below and the cloud layer (three.js gallery, ?island=1 and the Sky City at 18 km)

Context: same project as your rounds 3-5 (Sky City at 18 km, Gallery Hall on a floating rock island, ?island=1).
Your round-5 SEARCH/REPLACE edits are installed and working (textured island, hall centred on the rock, ground
detail hidden above ~6 km, smooth curved Earth shell, cloud tuning). Attached: the current 30-lobby.js,
11-clouds.js, 31-world.js, and a screenshot of the view down from beside the island today.

The owner's verdict: "can't see the ground or swirling clouds." Looking down from 17-18 km everything is a soft,
featureless blue-white haze: no readable ground, and the clouds are vague smudges. Please finish this properly:

1. THE GROUND FROM 18 KM. It should look like the real view from a high-altitude aircraft window: clearly
   readable land - green and brown fields and forest, mountains with snow and shadowed valleys, rivers and lakes
   catching the sun, a coastline and sea, a few towns as grey patches - crisp enough to see detail straight
   below and within ~20 km, then fading into blue atmospheric haze toward the curved horizon. Today the haze
   washes it all out; aerial perspective should be realistic (strong only toward the horizon, light straight
   down). Detail must hold up when you look straight down (multi-scale detail / detail textures, not one
   stretched low-res pattern). The existing ground world (the valley, lake, mountains) should sit inside this
   landscape and still be what you land in when you fly down; above ~6 km it can stay hidden as now, as long as
   the big Earth below shows the same place roughly where it is.

2. THE CLOUD LAYER. A real deck of cumulus / stratocumulus clouds well below the island (tops roughly 2-4 km),
   with clear shapes: puffy tops lit by the sun, shaded sides and undersides, gaps where the ground shows
   through, cloud shadows on the ground, and slow visible motion and swirling/evolving (drifting with the wind,
   forming and fading over minutes). Visible clearly within ~40 km and thinning toward the horizon. Use the
   volumetric clouds we have (CLOUDS in 11-clouds.js, Takram) if they can do it at this altitude; if they can't
   look good from above at 18 km, add a dedicated high-altitude cloud layer (e.g. a raymarched or layered
   cloud deck below you) and blend it with the volumetric clouds when you descend.

3. Keep the sky by altitude, the Sky City, the island, waypoints (M), autopilot (N) and the lander working, and
   the default start (no ?island=1, you start in the Sky City at 18 km) must also show this new Earth and cloud
   layer when you look down. Ground level (flying down to the valley) must still look as it does now.

4. Performance: must run smoothly on a mid-range PC at the "high" tier; scale it down on lower tiers (Q / tier
   settings in the code). No new network dependencies unless they're free CC0/public-domain files we can host
   ourselves (say exactly which files and where to get them, and keep them small).

How to reply (important, the files are big):
- Do NOT send whole files. Send only the changes, as SEARCH/REPLACE blocks, one per change:

  FILE: 30-lobby.js
  <<<<<<< SEARCH
  (exact lines copied from the attached file, enough to be unique)
  =======
  (the new lines)
  >>>>>>> REPLACE

- The SEARCH text must match the attached file exactly (same indentation), so it can be applied by a script.
  For a brand new file, send it whole as: NEW FILE: name.js followed by one code block.
- GLSL: every #include / #define must start on its own line.
- Keep comments short. End with a short summary of what you changed and what the owner should check,
  then the line END OF ROUND 6.
