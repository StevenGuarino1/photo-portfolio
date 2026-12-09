Round 34: THE WATERFALL - the infinity lake pours over the edge of the city, inside the glass, down to the promenade

three.js 0.187. Attached below: `excerpt.js` = the exact code sections involved (each headed with file + line range).
Our src files are CONCATENATED into one module in name order (no import/export; THREE and helpers in scope).
Answer with ONE NEW FILE `33v-waterfall.js` (function `buildWaterfall(ctx)` returning { update }) plus small
SEARCH/REPLACE blocks against the excerpt lines (format at the end).

## The idea (planned since the land plan; the owner loves waterfalls)
The west valley holds 3 lakes stepping down to the edge. The last one, the INFINITY LAKE (lakes[2]: level -277,
its dam at t 0.94 = r ~2350, ~150 m before the lip), overflows. Its water runs in a stone channel the last ~150 m
to the lip (the lip is at C.lipY = -320, r = C.RG = 2500), pours over the edge of the city and falls ~150 m down
the INSIDE of the dome glass to the rim promenade (C.lipY - 150 = -470), where it lands in a pool. The water is
pumped back up (the city's water loop), so nothing is lost: it all stays inside the glass (a REAL FIX already in
the foundation). From the infinity lake's shore the water seems to pour off into the sky; from the promenade below,
the rim people look up at a 150 m waterfall falling past their homes, with the Earth behind it through the glass.

## Where things are (see excerpt)
- The lake axis: `land.valleyAxisTh(2, t)` gives the compass angle; game angle a = (88 - th) deg (same rule as the
  land). At the edge (t ~0.99) that is game angle ~185 deg. lakes[2] has { tTop, tBot, level, crest, damT }.
- The last dam: a grassy earth berm (33z, the `else` branch for bi === 2) with a stone walkway on top.
- The lip: a 1.1 m glass rail all round (33r, 'Lip 1.1 m glass rail'), with gaps at lookouts; the LIP PATH (33z),
  a 4.2 m footpath ring at r 2472.
- The single dome: main dome equator at lipY - 50, radius RG + 45; below it the lower sheet (evalCanopy) curves in to
  the promenade's outer edge (RG + PROM_W = 2530) at yProm. So at the lip the glass is ~43 m outside the edge; the
  rim-home wall face is at r = RG from just under the lip down to the promenade.
- The promenade (RG .. RG + 30 at yProm): an ~80 m gap was already left in its trees/benches under the lake axis.
  A bike lane runs along its middle and slow shuttles glide along it (they must keep running past the pool).

## What to build (33v-waterfall.js; all sizes scale from C.RG / C.lipY where they depend on the city)
1. OUTFLOW CHANNEL: a stone-lined channel ~14 m wide from the last dam's spillway (lakes[2].damT) along the lake
   axis to the lip, water surface sloping gently down (flowing water material, scrolling), a low stone weir at the
   lip. A small arched FOOTBRIDGE carries the lip path over it.
2. THE EDGE: the glass lip rail gets a clean gap where the water goes over (with short end posts), and the falls'
   top is a smooth curling lip of water (a curved sheet bending from horizontal to vertical over ~6 m).
3. THE FALLS: a ~30-40 m wide sheet falling ~150 m, starting a few metres out from the wall face and curving a
   little outward (never touching the rim homes' windows, never touching the dome glass). Build it from 3-4 layered
   curved cards with a streaky falling-water texture scrolled by cityU.uTime at different speeds (back layers slower
   and darker, front layer bright with foam streaks), widening slightly toward the bottom; soft spray edges.
4. THE POOL: a stone basin on the promenade's OUTER half (r ~RG+14 .. RG+30, ~70 m along the ring) where the falls
   land: churning white foam ring, a mist cloud (2-3 big soft billboards, depthWrite off), and a low stone rim with a
   few benches facing the falls. The bike lane and shuttle path pass on the INNER half on a short low bridge, so the
   shuttles keep running (do not move the shuttle track; just make sure nothing blocks it).
5. NIGHT: calm. A faint warm uplight in the pool (emissive only) so the falls glow softly from below; no coloured
   show lights.
6. FAR VERSION: from > ~3 km, the falls are one simple card + the pool disc (<= 3 draw calls). From outside the dome
   at night the falls read as a faint pale ribbon behind the glass.

## Reality check (answer at the top)
- Water stays inside the glass the whole way (it does: the falls are between the wall face and the dome sheet).
- Spray near the rim homes: say how far the sheet stays from the wall face and from the glass (aim >= 8 m each).
- Flow: ~2-5 m3/s, pumped back up through the hull (the city's water loop); say so in a code comment.

## Do NOT
- Move the lakes, the dams, the lip, the dome, the rim wall, the fins, the shuttle track or anything in the city.
- Add any THREE light; Math.random() in placement (use rng); per-frame allocations (texture offsets only);
  shaders compiled after the title screen (build every mesh at load, even if hidden).

## Budget
Near (standing on the promenade at the pool, worst moment): at most +12 draw calls, +80k triangles, +0.3 ms GPU
(watch transparent overdraw: at most 4 falling layers + 3 mist billboards overlap). CPU per frame: only texture
offset updates. Report the numbers.

## ACCEPTANCE CHECK (answer each line at the top of your reply)
1. From the infinity lake shore the water runs to the lip and pours off the edge; the lip path crosses on a footbridge.
2. From the promenade the falls drop ~150 m into a foaming pool with mist; shuttles and the bike lane still pass.
3. The sheet never touches the rim homes or the glass (distances given).
4. Calm night glow only; no light added; no mid-flight shader compile; no frame > 50 ms; budget numbers given.

## Format
New file in full: `FILE: 33v-waterfall.js (NEW)` then the whole file. Edits: `FILE: <name>` then
<<<<<<< SEARCH / ======= / >>>>>>> REPLACE blocks, SEARCH copied exactly from the excerpt, each small. Call
buildWaterfall from 33g right after buildZones (it needs C.land and C.zones) and its update next to C.zones?.update.
Then a short summary with numbers and 3 camera spots (infinity lake shore, the lip footbridge, the promenade pool).
End with END OF ROUND 34.
