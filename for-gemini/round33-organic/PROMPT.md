Round 33: ORGANIC STREETS AND BLOCKS (the city should grow like a real hill town, not sit in rings)

three.js 0.187. Attached below: `excerpt.js` = the exact code sections involved (each headed with file + line range).
Our src files are CONCATENATED into one module in name order (no import/export; THREE and helpers in scope).
Answer with ONE NEW FILE `33y-streets.js` (pure data: the street network + lots, no THREE) plus SEARCH/REPLACE
blocks against the excerpt lines (33z-zones.js draws it). Format at the end.

## What the owner wants (his words, 2026-12-08)
"It still seems really stepped, not very natural feeling." Earlier: "seeing the other city in the distance and other
homes with the irregular shapes was much better." Today the houses are placed in concentric RINGS that follow the
contour (see "Polar-contour rings" in the excerpt), so from the streets and from the sky the city reads as bands /
steps. Replace that with a layout that grows the way real hill towns grow (Siena, Lisbon's Alfama, Positano,
San Francisco's hills): streets that wander with the land, blocks of different sizes and angles, small squares where
streets meet. Placeholder boxes stay (no real architecture yet), but WHERE and HOW they sit must look natural.

## What stays exactly as it is
The land (33l-land.js, its zones and selfTest), the kept zone (Downtown, the Sky Well and its 60 m plaza ring), the
Circuit, the 3 ridge lanes (the east one is the arrival boulevard), the terrace contour streets, funiculars, stairs,
lakes, streams, forest, markers, rim, dome, boosters. Height rules per zone stay: dense 6-10 floors, homes 4-6,
villas 2-3, civic 3-6, the 3 mid-towers 16 (3.3 m per floor). Ridge tints and the night-window shader stay.

## 1. THE STREET NETWORK (33y-streets.js, `makeStreets(land, C, lanes)` -> { streets, squares, lots })
Seeded (rng), deterministic, built once. Grow it from the existing main lanes (ridge lanes, Circuit, terrace
streets are the trunks, passed in as polylines):
- BRANCH streets leave the trunks every ~60-120 m (varied), at varied angles (not all 90 deg).
- A street's course follows the land: on gentle ground it may run straight-ish with a slight random curve; where the
  slope is steep it bends to run more ALONG the contour (car streets stay <= 12%). Where a direct link would be
  steeper than 12%, make it a STAIR LANE (pedestrian, narrow) instead of bending the road: real hill towns are full
  of these.
- Streets stop at the city's edge (zone becomes flank/forest/lake/lip) or join another street; a few dead-end lanes
  are fine; avoid parallel streets closer than ~40 m.
- Widths: main lanes as now; branch streets 8-10 m; alleys 4-5 m; stair lanes 3-4 m.
- Where 3+ streets meet, leave a small irregular SQUARE (20-40 m, paved) now and then (every ~250-400 m).
- Keep the plan's view rule: some streets on each ridge must run straight down toward a valley so they END IN A VIEW
  (of the valley and the other ridges across it, or the Earth over the edge).
- Never cross the kept zone, a valley, the lake, the Sky Well plaza ring, markers, or the lip zone.

## 2. BLOCKS AND LOTS
- Blocks = the land between streets. Split each block into LOTS of varied frontage (dense 15-30 m, homes 12-22 m,
  villas 18-35 m with gardens) along the street frontage, each lot's long axis facing its street (so buildings line
  the curving streets and turn with them). Corner lots may be wedge-shaped -> use a box sized to fit inside.
- Each lot gets one box (sometimes two stepped boxes on a slope: the lower one shorter, so roofs step down the hill
  naturally instead of in uniform bands). Height from the zone rule with seeded variety; neighbours differ a little.
- Gardens: villas leave ~40% of the lot open; homes ~25%; dense ~10% (courtyards).
- Keep the crisp city edge (the EDGE WALK along each ridge flank): lots stop where the city zone ends.

## 3. DRAWING (33z-zones.js, small SEARCH/REPLACE blocks)
- Replace the "Polar-contour rings" placement (and the now-unused step-band loop) with: for each lot -> the existing
  `tryAddBuilding` (keep its checks: zones, kept zone, Sky Well ring, lanes, markers), oriented to its street.
- Draw branch streets + alleys as ribbons (one merged mesh, pale asphalt for streets, pale stone for alleys/stairs,
  stairs get the same tread boxes as the existing stair-streets), squares as pale discs/polygons. Lamps: the existing
  calm warm lamp heads every ~35 m on streets (not alleys); no glowing roads.
- Trees: a few street trees on branch streets and in squares (reuse the tree instances; stay under the 24k cap).

## 4. THE LAKES SHOULD NOT LOOK LIKE A STAIRCASE
From the sky the 3 lakes read as a flight of dark steps (the dams are tall vertical stone walls). Make each dam an
EARTH DAM: a grassy embankment with a ~1:3 sloped downstream face (a stone crest walkway on top; the cascade stays
in a stone spillway channel down the middle). Shores get a soft reed/green margin (a light green ring ~10 m wide).

## Budget
Buildings stay ~2,500-3,500 boxes (instanced, same 4 meshes). Streets + squares + alleys: at most +6 draw calls and
+250k triangles; total change at the worst street spot <= +0.4 ms GPU, CPU must NOT rise (it is at 67% of budget):
everything is built once at load, spread over frames if needed, no per-frame work added.

## Do NOT
- Change the land, zones, kept zone, Sky Well, main lanes, lakes' levels, markers, rim, dome or boosters.
- Add any THREE light; Math.random() (use rng); per-frame allocations; shaders compiled after the title screen.

## ACCEPTANCE CHECK (answer each line at the top of your reply)
1. From above, no ring/band pattern: streets wander with the land, blocks vary in size and angle, squares appear.
2. From a street on a ridge you see other homes across the valley at varied heights and angles, and some streets end
   in a view down the valley or over the edge.
3. No car street over 12% (steep links are stair lanes); nothing crosses the kept zone, valleys, lakes or the Sky Well
   ring; the city edge stays crisp.
4. Height rules kept; buildings sit on the ground (none floating), roofs step down slopes naturally.
5. Dams are grassy earth embankments; lakes no longer read as a staircase.
6. Budget numbers given; no light added; no mid-flight shader compile; no CPU work per frame added.

## Format
New file in full: `FILE: 33y-streets.js (NEW)` then the whole file. Edits: `FILE: 33z-zones.js` then
<<<<<<< SEARCH / ======= / >>>>>>> REPLACE blocks, SEARCH copied exactly from the excerpt, each small.
Then a short summary with numbers and 2 camera spots (a street on the SW ridge looking across the lake valley;
above the NW ridge). End with END OF ROUND 33.
