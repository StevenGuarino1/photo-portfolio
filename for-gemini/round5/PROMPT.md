Round 5: fix the floating rock island and the view down to Earth (three.js gallery, ?island=1)

Context: this is the same project as your rounds 3 and 4 (the Sky City at 18 km, and the Gallery Hall on a
floating rock island with ?island=1, GALLERY_ISLAND in 30-lobby.js). Your round-4 code is installed. Attached
are the current files: 30-lobby.js, 31-world.js, 11-clouds.js, and a screenshot from the gallery's deck.

The owner tried ?island=1 and reported four problems. Please fix all four:

1. The top of the rock has no texture. It is flat grey / plain green and looks unfinished. Give the island's
   top surface a proper ground material (grass, earth, rock showing on slopes, like the main world's terrain
   shading in 31-world.js), and give the cliff sides a rock texture/shading instead of flat grey facets.
   The small satellite rocks should match.

2. The Gallery Hall sits on the edge of the rock, not on it. (GALLERY_ISLAND.cx = 210 put the west cliff right
   under the deck on purpose; the owner does not want that.) The hall, its deck and the lookout must stand
   well inside the rock, with solid rock and some grounds all round them (a margin of at least ~60 m on every
   side), and the floor() function must still give solid footing everywhere you can walk.

3. Looking down from the island there are no clouds over the Earth any more. From up here the owner wants to
   see a sea of soft, flowing clouds below (the volumetric clouds we already have: CLOUDS in 11-clouds.js,
   setAltOffset), drifting slowly, with the Earth showing through the gaps.

4. The Earth below looks jagged and weird: the ground world's low-poly mountains show up close under the
   island as sharp white spikes (see the screenshot), and the curved Earth looks messy. From 17.8 km it should
   read as a smooth, distant, hazy curved Earth with soft colour (land, water, haze toward the horizon) under
   the cloud sea. Detailed terrain only matters if you fly down there; it should not poke up through the view
   from the island. (Fading or hiding the near ground world's geometry when you're at island altitude, and
   letting the cloud layer and haze cover it, is fine.)

Keep everything else working: the default URL (no ?island=1) must look exactly as it does now, the Sky City,
waypoints (M), autopilot (N) and the lander must still work, and it must keep running well on a mid-range PC.

How to reply (important, the files are big):
- Do NOT send whole files. Send only the changes, as SEARCH/REPLACE blocks, one per change:

  FILE: 30-lobby.js
  <<<<<<< SEARCH
  (exact lines copied from the attached file, enough to be unique)
  =======
  (the new lines)
  >>>>>>> REPLACE

- The SEARCH text must match the attached file exactly (same indentation), so it can be applied by a script.
- GLSL: every #include / #define must start on its own line.
- Keep comments short. End with a short summary of what you changed and anything the owner should check,
  then the line END OF ROUND 5.
