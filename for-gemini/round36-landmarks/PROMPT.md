Round 36: DISTRICT LANDMARKS - give each part of the city its own character (above ground only)

three.js 0.187. Attached below: `excerpt.js` = the exact code sections involved. Our src files are CONCATENATED into
one module in name order (no import/export; THREE and helpers in scope). Answer with ONE NEW FILE
`33x-landmarks.js` (function `buildLandmarks(ctx)` returning { update }) plus small SEARCH/REPLACE blocks against the
excerpt (only to call it from 33g right after buildWaterfall, and its update next to C.waterfall?.update).

## Why
The city's land, streets and plain placeholder buildings are in. But the 3 ridges and the crown look the same: pale
boxes everywhere. The master plan gave each one a character and a landmark you can steer by. This round adds those
landmarks and a few signature places, still simple (clean massing, a few materials), but each one distinct and
recognisable from the street and from the sky. Calm and real: today's cities, a touch sharper. No neon.

## What to build (use the land API in the excerpt: land.height(u,v), land.zone, land.toGameUV(r, compassDeg),
## land.ridgeCompassAt(ri, r), land.markers.midTowers (3, one per ridge at the ring road), land.lakes, land.valleyAxisTh)
1. EAST RIDGE = THE ARRIVAL. At the top of the arrival boulevard where it meets the crown edge: a big open ARRIVAL
   SQUARE (~120 x 80 m, stone paving, a long reflecting pool down its middle on the boulevard axis, rows of trees),
   framed by a low colonnade on both long sides. Replace the east mid-tower box with a slim stepped tower (16 floors)
   with a lit crown (warm, calm).
2. SOUTH-WEST RIDGE = MARKETS + ARTS. At its ring-road square: a covered MARKET HALL (long barrel-vaulted glass roof
   on slender columns, ~100 x 40 m, stalls as small boxes inside) and next to it an ARTS HALL (a bold simple shape:
   e.g. a tilted wedge or a cluster of offset boxes, terracotta). The SW mid-tower becomes a twisted or set-back tower.
3. NORTH-WEST RIDGE = GARDEN QUARTER (the Sky Well is shelved; leave its area untouched). At its ring-road crossing:
   a terraced public GARDEN stepping down the slope toward the lake valley (3-4 planted terraces with stairs and a
   lookout pavilion at the bottom). Its mid-tower becomes a slim tower with planted balconies (green stripes).
4. THE FARM VALLEY HEAD: the glass grow towers get a proper look: tall slim glass cylinders with stacked internal
   growing floors (pink-violet glow at night, faint by day), linked at their feet by a glass walkway.
5. THE FOREST VALLEY: a timber LOOKOUT TOWER (~25 m) on the forest edge with a winding path, and 2-3 small cabins.
6. Each landmark sits on the ground (no floating), keeps clear of roads, the ring road and the lake shores, and
   replaces (hides) any placeholder box it overlaps (they are instanced boxes in C.zones; simplest: skip drawing
   your landmark where it would overlap a box larger than ~30% of its footprint and report which you skipped).

## Rules
- Calm night: warm lit windows/edges only, emissive only, NO THREE lights. No Math.random() (use rng). No per-frame
  allocations. Build every mesh at load (warm-up compiles shaders). farLayer() on every material.
- Far version: from > ~3 km each landmark is 1-2 merged meshes.
- Budget: at most +40 draw calls and +250k triangles near; +0.4 ms GPU.

## ACCEPTANCE CHECK (answer each line at the top)
1. From the sky you can tell the east, south-west and north-west ridges apart by their landmarks.
2. Arrival square, market hall, arts hall, garden terraces, grow towers, forest lookout all built and grounded.
3. No light added; no mid-flight shader compile; budget numbers given.

## Format
`FILE: 33x-landmarks.js (NEW)` then the whole file; edits as FILE / <<<<<<< SEARCH / ======= / >>>>>>> REPLACE,
SEARCH copied exactly from the excerpt. End with a short summary, 3 camera spots, and END OF ROUND 36.
