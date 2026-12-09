Round 37: CROWN KIT TUNING PASS (look only; no new buildings)

Your round 36 crown kit works (120 fps, 65k tris, no errors). Steven looked at it. Fix how it LOOKS. Attached:
the current crown-lab/crown-kit.js and crown-lab/index.html (your round 36 files), plus 3 screenshots (day lineup,
towers close, night) if Steven attached them.

## Fix these
1. GLASS READS AS WHITE PLASTIC. From any distance the tower glass looks milky white. Make it read as real glass:
   darker, deeper, more reflective (sky + neighbours in the PMREM env), fresnel brighter at grazing angles, interior
   rooms visible but dimmer by day (rooms are darker than the outside light). Mullions/fins stay pale, so the
   contrast pale-frame vs dark-glass gives the facades depth. Keep it opaque and cheap (same interior-mapping idea).
2. EVERYTHING IS BRIGHT WHITE, WASHED OUT. Keep the light family but add life: warmer off-white structure (not
   pure white), more visible warm timber, richer and more varied greens (more planting mass on terraces, sky gardens
   and roofs), a little contrast between buildings. Calm and vibrant, never grey, still no neon.
3. NIGHT LOOKS PATCHY AND BEIGE. Fewer rooms lit (~35-45%), each lit room a warm glow with soft falloff, unlit
   rooms dark glass. Structure faintly visible. Control centre stays the only cool-white light.
4. LAB: the "Street Eye (1.7 m)" camera lands inside a building's fins. Place it on the street ~25-40 m in front
   of the focused building, looking up at it. Pad ground: a slightly darker warm grey so buildings separate from it.
   Also fix the shadow type warning (PCFSoftShadowMap removed in 0.187: use PCFShadowMap).

## Rules
Same as round 36 (FOUNDATION). Same budgets. No new lights. Do not change builder signatures or layout logic.

## Format
SEARCH/REPLACE blocks against the attached files (FILE / <<<<<<< SEARCH / ======= / >>>>>>> REPLACE, SEARCH copied
exactly). Only the changed parts. Then 3 lines: what changed per fix. END OF ROUND 37.
