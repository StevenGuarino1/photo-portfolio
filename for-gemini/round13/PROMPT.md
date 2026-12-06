Round 13: make the Sky Well the heart of its district (three.js 0.187; attached: 33g-skycity-gemini.js, current)

The Sky Well today: WELL = { c: [-546, 873], r: 160, ro: 163.5 } - a round shaft straight through the floating city
(you can see clouds and Earth far below through it), lined with homes (homeWall "cityShaftHomes"), ledges, pods,
lifts, vines, falls, a café/home ring round the rim, a ring road at r 205, the canal ending in a culvert at its edge.
The owner loves it ("the fact that people are living under there") and wants it to become the district's whole idea.

From inside the city the Earth and sky below are only visible through this hole, so it is the city's window down.

Please:
1. BIGGER + ORGANIC: replace the circle with a large, organically shaped cutout (smooth irregular outline, think
   a natural sinkhole / canyon mouth), roughly 2.5-3x the current area, centred near the current spot, kept clear of
   the rim, the canal mouth and other landmarks. Every system that uses WELL (lot exclusion, roads, terrain
   grading H, ground discard, glass cap, rim ring/lamps, walkers, collision lines) must follow the new outline.
   Keep a clear railing everywhere along the edge (with C.lines collision).
2. A DISTRICT BUILT AROUND IT: terraced rim promenades stepping down into the opening, cafés and balconies facing
   it, 2-3 footbridges / a glass skybridge spanning parts of it, a viewing platform cantilevered out over the void.
3. MORE LIFE DOWN THE SHAFT: homes on the walls on several tiers with lit windows and balconies, hanging gardens,
   walkways and stairs between tiers, cable lifts moving up and down, a waterfall from the canal culvert falling
   into the void (mist), birds, people on the walkways, warm lights at night. Dynamic, inhabited, a little vertigo.
4. A VIEWING APARTMENT: one tall tower right on the rim (the district's landmark) with a walkable apartment high up
   (say 120-200 m): a real interior (living room, kitchen bar, sofa, plants, lamps, floor-to-ceiling glass on the
   side facing the cutout, a glass-floor balcony). From there you must be able to look down into the cutout AND
   through it to the clouds / Earth below, and out over the whole city under the dome. Reach it with an elevator
   door at the tower's base (a teleport between door and apartment is fine; match how other spots/doors work in
   the file). Add it as a landmark/waypoint ("Well Tower"). Walkable floor + wall collision inside.
5. Performance: the city must keep its frame rate (instancing / merged geometry, LOD the shaft detail, shared
   materials, farLayer + kU like the rest). Don't break the far view or anything else in the city.

Reply format (important; the file is big and your output is limited):
- Only SEARCH/REPLACE blocks against the attached file, many SMALL ones (each SEARCH just a few lines, enough to be
  unique; never re-quote large unchanged code). Big new code can go in a NEW file sent whole as
  `FILE: 33w-skywell.js (NEW)` + one ```js block, called from 33g.

  FILE: 33g-skycity-gemini.js
  <<<<<<< SEARCH
  (exact lines from the attached file)
  =======
  (the new lines)
  >>>>>>> REPLACE

- SEARCH must match exactly (same indentation). GLSL #include/#define on their own lines.
- If you run long, stop at a block boundary and write CONTINUED.
- End with a short summary (incl. the apartment's location and how to get there), then END OF ROUND 13.
