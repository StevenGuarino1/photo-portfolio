Round 29: THE RIM - the wall of homes under the lip, its glass canopy, the promenade and the machinery band

three.js 0.187. Attached below: `excerpt.js` = the exact code sections involved (each headed with file + line range).
IMPORTANT: our src files are CONCATENATED into one module in name order (no import/export between them; THREE and
helpers are in scope). Answer with ONE NEW FILE `33r-rim.js` (function `buildRim(ctx)`) plus small SEARCH/REPLACE
blocks against the excerpt lines (format at the end). No full copies of our files.

Pictures attached (look at them first):
- `rim-sketch-2026-12-08` = Steven's own sketch over a screenshot (the reference; the story section of the foundation
  describes it). White = main dome, blue = the second glass canopy, orange = promenade, red = below it, green = plants.
- `rim-wall-150m` = side cut to true scale: the whole city (top) and the edge zoomed in (bottom). Approved.
- `rim-round-plan` = what this round adds, seen from outside (top) and 1 km of wall front-on (bottom). Approved.
  Its "airlock gap" label is outdated: the pad sits ABOVE the canopy, so it is the airlock FIN in item 5 instead.

## What the owner wants (his words, 2026-12-08)
"That rim wall is going to be sitting below the edge ... where the glass hits is going to be on top of homes ...
and then another glass dome will come out of that wall." On the boosters: "a really rough placeholder shape ...
kind of oversized, because we know this is impossible, so have it be kind of huge." "Little details matter here."

## Where things are now (see excerpt)
- Frame: buildSkyCityG's `root` group, units = metres, y up. Deck edge (the LIP) at radius `C.RG` = 2500,
  height `C.lipY` = -200. `S = C.R / 360` (C.R = 1500 = the old layout radius; S is the old scale factor).
  `toXZ(u, v)` maps city (u, v) to root-local x, z. +u (angle 0) points to the AIRLOCK pad.
- Under the lip today: the deck band (cylinder at RG, lipY-6S..lipY), a 300 m plain hull WALL at RG whose
  `hullSkin` window pattern stands in for the rim homes, a SKIRT from the wall's foot inward/up to the old cone at
  r 1350, and two old outer RING bands (`ringM` + `bandM`, at RG+22S and RG+6S) with light strips.
- The airlock pad sits OUTSIDE the lip on the outer ledge: centre u = RG+60, half-size 17 (so u RG+43..RG+77),
  top at y = lipY-6, slab down to ~lipY-14; the airlock block runs from u RG-26 to the pad. Built in buildCityPadG.
  Do not edit it.
- 8 glowing lift vents on the hull cone (radius ~930) and the core vent under the centre: keep them visible.
- The Sky Well's shaft ends on the old cone (r < 1335): never touch the cone.

## What to build (all in 33r-rim.js, called from buildSkyCityG like buildSkyWell is)
Every size below scales from C.RG / C.lipY where it depends on the city size (foundation rule 1); the human-scale
ones (floor 3.3 m, balcony, lift cabin, tree) are fixed metres.

1. THE RIM-HOME WALL. Outer face at r = RG, from just under the deck band (lipY - 6S) down to lipY - 150, about
   15 m deep (inward). ~40 floors of homes at 3.3 m. Every home touches the outer face (a window to Earth).
   - WARM HOMES, DARK MACHINES: the homes are warm and lived-in (pale warm stone / light concrete, wood-toned
     balcony undersides, warm glass); the fins' frames, the industry band, the cooling ring and the machinery
     band stay dark metal. The contrast is the point: people above, machines below.
   - BALCONIES NOT ALL THE SAME: a seeded mix of shallow and deep balconies, some double-height bays, some
     recessed loggias, so the rhythm breaks up like a real building (in the shader far away, in the near pool
     close up). Never a perfect grid.
   - Far/mid look = one shader on the wall surface (like hullSkin but better): window grid per floor, mullions,
     balcony slabs every floor as a faint ledge line, and PLANTS (green window boxes, trailing vines on some
     columns of homes: Steven drew green lines down the wall).
   - SKY STREETS: every ~10 floors an open-air street along the outer face, set back ~4 m into the wall, one
     floor tall, with planters/small trees, benches, a few small shop fronts and play spots (3-4 of them between
     the lip and the promenade). Each band of ~10 floors is its own little neighbourhood. From outside they read
     as 3-4 green horizontal stripes across the wall. Far: part of the wall shader (a recessed, greener, warmer
     band); near: a few instanced props in the near pool. Every home still has its own outer window.
   - LIT WINDOWS that look real: per-window hash, not every window lit; mix of warm (2700 K) and a few cool
     (4000 K) and dark; curtains (some lit windows half-dimmed). The lit share follows the city clock
     `cityU.uCityHour` (already in cityU): day ~5% visible glow, evening 18-23 h ~60%, after midnight falls to
     ~15%, dawn ~25%. Changes must be smooth (fade per window over a few seconds of game time, no popping).
   - Near detail (within ~600 m of the camera only): a camera-following pool of instanced balconies with glass
     rails, planters and window frames on the nearest stretch of wall, rebuilt only when the camera has moved
     > 100 m and spread over several frames (<= 4 ms per frame). Every mesh exists from build time (warm-up).
2. THE SECOND GLASS CANOPY (blue in the sketch). A ring-shaped glass surface of revolution: springs from the
   wall just under the deck band (lipY - 6S), bulges OUT to ~RG+45 about a third of the way down, and comes back
   in to meet the promenade's outer edge (RG+30) at lipY - 150. Clear glass, faint pane lines (~10 m panes),
   a soft reflection/fresnel so it reads as glass from outside at a grazing angle; you must see the homes through
   it. It is airtight: the rim lives in air.
   - A thin GLOWING LINE traces the canopy's curve (along its top seam where it springs from the wall and along
     its foot), emissive, stronger at night, so from km away at night you see the canopy's outline above the belt
     of windows.
3. THE PROMENADE at the wall's base, under the canopy: a ring deck from RG out to RG+30 at lipY - 150.
   Shops in the bottom 3 floors of the wall (shop-front glow at night). The ring is ~15.7 km round, too far to
   walk: a BIKE LANE runs along the middle of the deck (painted strip), and a slow SHUTTLE (small rounded
   placeholder cars, a few per sector) glides along it, animated in the vertex shader like the lift cabins. Trees (instanced, simple) and benches and
   lamp posts along it (instanced, emissive lamp heads: NO real lights). A low glass rail at the canopy foot.
   - At every fin (below) a small PLAZA: the bottom 3 floors step back ~20 m into the wall over ~80 m either side
     of the fin, making a covered square at the lift's foot. The canopy stays a clean surface of revolution.
4. 32 FINS = the airtight BULKHEADS (one every 11.25 deg, ~490 m apart). Each is a radial wall ~6 m thick from
   the wall face out to the canopy glass, following the canopy's profile and sealed to it, from the deck band
   down to the promenade. At promenade level (and at each sky street) a big AIRTIGHT DOOR through the fin, like a
   ship's bulkhead door: thick rounded frame, heavy hinge, standing open almost all the time. Pale, lighter than the
   wall, so the ring reads as 32 neighbourhoods.
   - A glass LIFT CORE in each fin, ~8 m wide: the EXPRESS from the promenade up to the top of the city, with a
     CHECKPOINT lobby at the lip (a plain lit gatehouse block; the story: going up is checked, coming down is not).
     Ordinary lifts for getting around the rim are hidden inside the wall (not modelled). Visible CABINS: 2 per core, moving up and down, animated cheaply (one InstancedMesh for all 64 cabins,
     moved in the vertex shader from cityU.uTime with a per-instance phase; no per-frame JS loops over instances).
   - Each of the 32 neighbourhoods has its own soft ACCENT COLOUR (muted, seeded from a pleasant palette): on its
     balcony rails, awnings, sky-street planters and its fin number. Subtle from outside, clear up close.
   - A big painted NUMBER on each fin, 1-32, counting counter-clockwise from the airlock (fin 1 is the airlock fin),
     visible on both faces near the top and readable from outside through the canopy. One canvas atlas texture.
   - A red BEACON on the lip above each fin: slow aircraft-style blink (~1.5 s on/off, fins out of phase a
     little), emissive only (NO lights; foundation: never change the light count).
5. THE AIRLOCK FIN (fin 1, angle 0). The pad juts out above the canopy. Make this fin wider (~60 m) and let it rise
   into a support under the pad, carrying a lift from the promenade up to the pad level. The pad and its slab must
   NOT cut the canopy glass; if they would, cut the canopy there and close the cut with flat glass end walls.
   Add a row of APPROACH LIGHTS: ~12 white-gold emissive points out along +u from the pad's outer edge (as if on a
   thin boom, or floating marker buoys), sequenced like runway lights (one pulse running outward every ~2 s).
6. BELOW THE PROMENADE: INDUSTRY + THE COOLING RING, lipY - 150 to lipY - 200, on the hull face at RG.
   The top part: rows of warm-red industry windows. The lower ~12-15 m: the cooling "gill ring" from the needs
   sheet: a band of tall louvres with big fan discs behind them (dark metal, faint glow at night). It dumps the
   city's heat, so it should look mechanical and heavy.
7. CHANGES TO THE HULL (SEARCH/REPLACE in 33g): the 300 m hull wall is replaced by the rim (wall + industry band),
   so set its height to 200 (C.hullWall = 200; skirt now from lipY - 200). Remove the two old outer RING bands
   and their light strips (`ringM`/`bandM` loop) and the `C.bandM` line in update(); they would cut the canopy.
   Keep the deck band, the skirt, the cone, the vents and the dome exactly as they are.
8. CHUNKY MACHINERY BAND: right under the cooling ring, all the way round, a band of big plain black boxes
   (20-60 m, varied, merged into a few meshes) on the top of the skirt. Placeholder "heavy industrial stuff".
   The boosters will hang from it NEXT round (round 30): the boosters in `rim-round-plan` are NOT this round.
   Leave room: no boxes in 6 gaps of ~250 m, evenly round at angles 30, 90, 150, 210, 270, 330 deg from the
   airlock (where the 6 auxiliary boosters will hang), and keep the hull's bottom disc under the centre clear.
9. FAR VERSION (foundation rule: ships with the asset). From > ~3 km away the whole rim (wall, canopy, promenade,
   fins, industry band) is a few merged meshes with the wall shader only: <= 15 draw calls and 60k triangles
   including the machinery band. Near pools switch off. Use `farLayer(m, key, kU)` on every material, like the hull.

## Do NOT
- Move or change anything on the surface, the dome, the Sky Well, the apartment, the Wedge pad, the airlock pad
  and its block, the lift vents or the core towers. Do not touch the old cone.
- Add any THREE light, or hide/show anything holding one. Glow = emissive / additive only.
- Use Math.random() in placement; use rng(seed). No per-frame allocations. No shader built after the title screen
  (make every mesh at build time, even empty/hidden, or call WARMUP.compileObject when created).
- Do the glass rail along the lip top, the real Earth view below, frost, robots, sound or ANY booster (round 30).
  (Later rounds.)

## Budget (the rim is one of the big items the foundation's kept-back 30% is for)
At the worst rim spot (standing on the promenade at a plaza, looking along the ring, day and night): at most
+250 draw calls, +1.5M triangles, +0.6 ms GPU at 4K. Far version as in item 9. Report the numbers you expect.

## ACCEPTANCE CHECK (answer each line at the top of your reply)
1. From outside (e.g. 4 km out, level with the lip) the rim reads like Steven's sketch: dome lands on the lip,
   the canopy bulges out from under it, homes behind glass, promenade at the base, industry + cooling band below,
   the black machinery band under it; at night a glowing belt of windows with blinking red beacons.
2. The wall face is at r = RG, 150 m from the lip down to the promenade, ~15 m deep; every home has an outer window.
3. 32 fins with numbers 1-32, lift cores with moving cabins, a plaza at each fin; fin 1 is the airlock fin and
   nothing cuts through the canopy or the pad.
4. Lit windows follow the city clock smoothly; nothing pops.
5. No light added; no shader compiled mid-flight; no frame > 50 ms (check.py routes); budget numbers given.
6. Everything else in the city looks exactly as before (balcony, Wedge pad, Sky Well rim, core towers).

## Format for edits
New file in full:
```
FILE: 33r-rim.js (NEW)
(whole file)
```
Edits to existing files:
```
FILE: 33g-skycity-gemini.js
<<<<<<< SEARCH
(exact lines copied from the excerpt, keep the indentation)
=======
(replacement)
>>>>>>> REPLACE
```
One block per change; keep each SEARCH small (just enough lines to be unique). SEARCH must match the excerpt
exactly. Then a short summary: what you built, the numbers (draw calls, tris near/far), and how to look at it
(a camera spot outside, one on the promenade). End with END OF ROUND 29.
