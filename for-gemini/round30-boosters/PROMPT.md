Round 30: THE BOOSTERS - rough placeholder blocks

three.js 0.187. Attached below: `excerpt.js` = the exact code sections involved (each headed with file + line range),
including the rim module 33r-rim.js from round 29. Our src files are CONCATENATED into one module in name order (no
import/export; THREE and helpers are in scope). Answer with ONE NEW FILE `33s-boosters.js` (function
`buildBoosters(ctx)`) plus small SEARCH/REPLACE blocks against the excerpt lines. No full copies of our files.

Pictures: `rim-round-plan` (the 6 gimballed auxiliaries and where they hang; IGNORE its tall main booster) and
`main-booster-options` (Steven picked D, THE WATERFALL, for the main booster).

## Story
WHERE THINGS ARE NOW (changed since this was first drafted): the lip is at C.lipY = -320; one continuous glass dome
runs from the top past the lip down to the promenade (lipY - 150); under the promenade the industry + cooling band
ends at lipY - 200 (-520) and the round-29 machinery band hangs below it with its 6 gaps. The hull: the old cone
(coneY) from the hull knee at r 1150 down to the bottom disc (r = C.R * 0.32 = 480, y = -136 * S = -567), and a
straight skirt from the knee out to the wall foot. All of it is in the excerpt.

The boosters are part of the city's one big lie (nothing real could hold it up), so they are deliberately HUGE.
Steven: "fire and mist just pouring out", "it can't just look like a normal booster", "way shorter and fatter".
This round = ROUGH BLOCKS + a simple placeholder plume. The real fire/smoke effect and the final design come later,
so keep the plume in its own small part of the file, easy to swap out.

## What to build (sizes scale from C.RG where they depend on city size)
1. MAIN BOOSTER = THE WATERFALL, under the centre, hung from the hull's bottom disc by 4-6 heavy black arms /
   machinery blocks. NOT a nozzle or bell. 3 stacked plates, upside-down stepped, each WIDER than the one above:
   ~1.1 km, ~1.25 km, ~1.4 km across, each ~60-80 m thick, total ~300-400 m tall. Plain dark metal boxes / short
   wide cylinders with a few thick panel lines. Fire spills off the edge of EVERY step like a glowing waterfall
   (white-hot at the edge, orange, fading down ~200-400 m), and a glowing underside on the bottom plate. No gimbal.
   The core vent (C.ventM disc under the centre, opacity animated in update()) stays in use: put it as the
   glow under the bottom plate or between plates. Do not cover the 8 lift vents on the cone.
   SEEN FROM THE SKY WELL (new, important): the Sky Well is a shaft through the city at game angle ~121 deg, centre
   r ~1000 (C.well / C.wellPtUV give its outline). In parallel with this round its bottom becomes a GLASS FLOOR set
   into the hull cone (y ~ -250 to -330 there). Looking down through it toward the centre, Steven must see the main
   booster's stepped plates and the fire spilling off them, with the Earth beyond. So: the plates' outer edges
   (r ~550-700) and their fire must be in clear view from there; nothing (arms, machinery) may block that line of
   sight; the side of the booster facing the well gets the most detail.
2. 6 AUXILIARY BOOSTERS on gimbals, hung from the round-29 machinery band in its 6 gaps (30, 90, 150, 210, 270,
   330 deg from the airlock, radius ~2350). Each ~200 m across, ~300 m tall, a simple tapered bell inside a big
   GIMBAL RING (two pivots), tilted a few degrees toward the centre, slowly swivelling +-3-5 deg out of phase as if
   holding the main booster steady (rotate their 6 groups in update(): cheap). A glowing nozzle and a short flame.
3. PLACEHOLDER PLUME (its own section, easy to replace): under the main booster a wide churning curtain of exhaust
   MIST spreading out and down (~3 km wide, fading 2-3 km below the city), lit orange near the top; smaller ones
   under the auxiliaries. A few big soft layers (cones / crossed billboards) with ONE shared scrolling canvas-noise
   texture moved by cityU.uTime, depthWrite off. Low overdraw: at most 4 layers for the main plume, 2 per auxiliary.
4. FAR VERSION: from > ~3 km all boosters + plumes <= 10 draw calls, 40k triangles. farLayer() on every material.

## Do NOT
- Add any THREE light or hide/show anything holding one (glow = emissive / additive only). No Math.random() in
  placement (rng(seed)). No shader compiled after the title screen. No per-frame allocations.
- Touch the rim, the surface, the dome, the airlock, the cone, the lift vents or the Sky Well (Claude is changing the
  Sky Well and its glass floor at the same time: do not edit 33w-skywell.js or anything about the well).

## Budget
Seen from below at 2 km (worst spot): at most +80 draw calls, +300k triangles, +0.5 ms GPU at 4K. Report numbers.

## ACCEPTANCE CHECK (answer each line at the top of your reply)
1. From the Sky Well glass floor (r ~1000, game angle ~121 deg) the main booster's steps and fire are in clear view.
2. From below/outside: one huge, short, fat stepped main booster with fire spilling off every step, held by heavy
   black arms; 6 gimballed auxiliaries round the rim, visibly swivelling; a big mist plume underneath.
3. Nothing reads as a normal rocket nozzle on the main booster.
4. No light added; no mid-flight shader compile; no frame > 50 ms (check.py routes incl. the drop below 5 km).
5. Everything else looks exactly as before.

## Format
New file in full: `FILE: 33s-boosters.js (NEW)` then the whole file. Edits: `FILE: <name>` then
<<<<<<< SEARCH / ======= / >>>>>>> REPLACE blocks, SEARCH copied exactly from the excerpt, each small.
Then a short summary (numbers, a camera spot below the city to look at it). End with END OF ROUND 30.
