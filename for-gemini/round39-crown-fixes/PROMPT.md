Round 39: CROWN KIT, LOOK + CLIPPING FIXES (no new buildings, no new features)

Attached: the current crown-lab/crown-kit.js and crown-lab/index.html (your round 38), and screenshots of the
current state (each building: focus, street eye, night). Steven loves the furnished rooms and the night look: keep both exactly as they are.

## Fix
1. DAY GLASS too dark and smoky. Go back toward round 36's light, airy day look: you can clearly see INTO the rooms
   and furniture by day; sky reflection mostly at grazing angles. Night stays exactly as round 38. Put the day look
   in named settings at the top of the kit (GLASS.dayLightness, GLASS.dayInteriorVisibility, GLASS.reflection).
2. BLACK BANDS on every floor: remove them (the dark spandrel bands in the window texture). Go back to round 36's
   window texture style (light, fine mullions), tuned so it is not washed out.
3. LATTICE (tower B) sky-garden ceiling: light stone colour, not wood.
4. TREES CLIP through slabs, roofs and glass everywhere (Control Centre ring garden, Council Hall roof, Lattice,
   Stack, others). Make ONE helper plantTree(bucket, x, ySoil, z, wantH, wantR, rng, clearance) that every tree
   goes through. It gets the free headroom above (to the next slab/roof/soffit) and the free radius around; it
   picks the biggest tree that fits with a margin (~0.5 m), else a smaller tree, else a shrub, else nothing.
   Use it for every tree and shrub in the kit.
5. STACK (tower C): bigger gaps between the hung blocks (enough for full trees on each terrace), keep total height h.
6. COUNCIL HALL: the glass roof lantern clips through the roof; make it sit cleanly in a roof opening.
7. BRIDGE: looks poor from above; make the walk surface and planters read well from the sky (calmer path colour,
   clean planter edges).
8. SELF-CHECK: plantTree records every failure it had to resolve, and any tree/shrub/glass part that still
   intersects a slab, roof or wall. Expose kit.report() -> { treesPlaced, treesShrunk, treesSkipped, clips: [...] }
   and show "Clipping: N" on the lab page. It must be 0. Also set window.kit = kit in index.html so our
   test script can read kit.report().

## Rules
Same as before (FOUNDATION, budgets, no lights, chained onBeforeCompile, bump customProgramCacheKey, no per-frame
allocations). Don't change builder signatures, layout, the night look or the furnished rooms.

## Format
SEARCH/REPLACE blocks (FILE / <<<<<<< SEARCH / ======= / >>>>>>> REPLACE, SEARCH copied exactly) against the
attached files; if more than ~40% of crown-kit.js changes, send it whole (FILE: crown-lab/crown-kit.js (WHOLE)).
Start with one acceptance line per fix (with the kit.report() numbers). END OF ROUND 39.
