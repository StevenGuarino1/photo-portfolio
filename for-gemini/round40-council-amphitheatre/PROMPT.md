Round 40: COUNCIL HALL REDESIGN, "THE AMPHITHEATRE + LANTERN" (replace councilHall() only)

Attached: the current crown-lab/crown-kit.js and crown-lab/index.html (your round 39). Steven finds the current
council hall generic and the glass lantern through the roof looks buggy. Replace councilHall() entirely (same
signature). Touch nothing else except what the new builder needs.

## The idea (story)
The founders' families govern from here, but in public. Because it never rains in the dome, the council hall is an
open-air AMPHITHEATRE: a great stair of public seating facing the city. The council chamber sits UNDER the seating
behind a curved glass front. People literally sit above the council. Concerts, assemblies, people in the sun.
On the high back edge sits a small circular LANTERN: the area's landmark, modest by day, beautiful at night.

## Build
1. THE BOWL: a fan-shaped (about a half circle) stepped seating bowl, ~70-80 m across, rising ~12-14 m from front to
   back. Wide pale-stone terraces with warm timber seat tops; a few aisles/stairs cutting down through it; some steps
   planted with low green strips (through plantTree). Clean edges, nothing generic.
2. THE FORUM: at the bottom, an open paved forum/stage floor facing the steps; a slim speaker's platform; open to
   the plaza on the front side so it feels public.
3. THE CHAMBER: under the bowl, a curved glass front (interior-mapped glass) facing the forum, with entrance doors
   and a deep timber-soffit overhang (the underside of the lowest steps). The chamber is a real place: council
   tables inside will come from the furniture round later; for now the existing furniture atlas is fine.
4. THE TOP RIM: a promenade along the top edge of the bowl with a glass balustrade and a few trees (plantTree).
5. THE LANTERN (the landmark): CIRCULAR, at the high centre of the back rim. Not big: ~10-14 m across, ~7-9 m tall.
   A drum of fine vertical fins / timber lattice around frosted glass, a thin pale roof disc. By day it reads as a
   refined little pavilion. At NIGHT it glows warm gold from inside, evenly, with a bright thin ring at its top
   edge, so from across the crown you can tell what it is (a calm warm landmark; no lights, emissive only; the
   Control Centre stays the only cool-white light). People can walk into it from the top promenade.
6. FOOTPRINT: fit within ~85 x 70 m (the layout will place it later).
7. FAR VERSION: keeps the bowl's stepped silhouette and the glowing lantern ring at night.

## Rules
Same as before (FOUNDATION, budgets: <= 25k tris near, <= 6 draw calls; far <= 2k tris, 1-2 draw calls; no lights;
chained onBeforeCompile; no per-frame allocations). Every tree/shrub through plantTree with obstacles registered;
kit.report() clips must stay 0. Keep the lab entry for the council hall (rename its label to "2. Council
Amphitheatre"), and move its Street Eye camera so it looks up the steps from the forum.

## Format
FILE / <<<<<<< SEARCH / ======= / >>>>>>> REPLACE blocks, SEARCH copied exactly from the attached files (replace the
whole councilHall function in one block). Start with acceptance lines (incl. kit.report() numbers). END OF ROUND 40.
