Round 39: CROWN KIT POLISH from Steven's walk-through (no new buildings)

Attached: the current crown-lab/crown-kit.js and crown-lab/index.html (your round 38). Steven loves the furnished
rooms and the night look: keep both exactly. Fix these:

1. DAYTIME GLASS TOO DARK. Go back toward round 36's light look by day: lighter, airier glass you can see INTO more
   (rooms and furniture clearly visible in daylight), sky reflection still present at grazing angles. Night stays
   exactly as round 38. Expose the day look as named settings at the top of the kit (e.g. GLASS.dayLightness,
   GLASS.dayInteriorVisibility, GLASS.reflection) so Steven can nudge it later without touching the shader.
2. SKY-GARDEN CORE (tower B, any open garden floor) shows furnished office rooms. It must be a LIFT CORE: lift doors
   (2-3 per side facing the garden), a lit lobby strip, and an exit/stair door on each floor; no interior-mapped room
   glass on it. Make it a reusable part liftCore(...) usable in any building.
3. PATIO SET on the sky gardens and roof terraces (bare minimum, believable): a grill station (counter + grill +
   prep surface), 3-5 tables with chairs, a slim shade sail or pergola over part of the seating (trees shade the
   rest), benches and planters along the edges, a drinking fountain. Make it a reusable part patioSet(area, seed)
   that scales to the space; instanced, cheap; nothing floating, nothing blocking the view out.

## Rules
Same as before (FOUNDATION, budgets, no lights, chained onBeforeCompile, bump customProgramCacheKey, no per-frame
allocations). Don't change builder signatures, layout or the night look.

## Format
SEARCH/REPLACE blocks (FILE / <<<<<<< SEARCH / ======= / >>>>>>> REPLACE, SEARCH copied exactly) against the attached
files; if more than ~40% of crown-kit.js changes, send it whole (FILE: crown-lab/crown-kit.js (WHOLE)). Start with
one acceptance line per fix. END OF ROUND 39.
