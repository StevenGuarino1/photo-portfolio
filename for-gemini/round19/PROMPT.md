Round 19: give "the Wedge" WINGS, a slimmer body, and wing-mounted boosters - SEARCH/REPLACE edits only

Attached: `36a-wedge-model.js` - the procedural three.js 0.187 model `buildWedge(variant, opts)` you built in round 16
(plus small fixes since: twin dorsal tanks, new hull skin, closed rear cap). The owner LOVES the cockpit - do not
change anything inside section 7 (cockpit interior) or section 8 (canopy variants) beyond what the narrower body
strictly needs.

## Why
The craft now flies like an airplane (lift from airspeed, stalls, spins) - it needs wings to look right. The owner:
"it needs wings; narrow the fuselage and add wings so the overall footprint isn't too crazy; have the boosters
attach to the wings, not clip on to those clamps on the pod." Later the boosters will wait on a launch rack; the
HOOKS live on the boosters, so the Wedge itself carries only clean hardpoints.

## Changes
1. **Slimmer rear body**: rear hull (section 4 profile, `BODY.halfW` etc.) from 2.88 m to ~2.1-2.2 m wide. The
   cockpit may stay its current width where it must (2 seats side by side), tapering into the slimmer body behind it.
   Keep length ~6.2 m. Re-seat anything that hangs off the hull sides (patch panels, rails, RCS clusters, legs,
   feed lines) so nothing floats or clips.
2. **Wings** (new section, after the hull): mid-set, moderately swept, slightly tapered lifting-body wings that grow
   out of the lower hull chines. Total span ~8.5 m (tip to tip). Root chord ~2.6 m, tip chord ~1.1 m, ~25 deg
   leading-edge sweep, ~4 deg dihedral, real thickness (airfoil-ish, thicker at the root). Outer Wilds spirit:
   riveted cream panels (reuse the hull material/skin), a couple of mismatched patch panels, dark heat-shield on the
   underside like the belly, orange-tipped wingtips with small canted WINGLETS, red/green nav lights moved to the
   wingtips, small flaps/ailerons drawn as panel lines with visible hinge brackets. Move the tail-corner RCS clusters
   to the wingtips if that reads better.
3. **Boosters on the wings**: delete the heavy hinged clamp arms on the hull entirely (geometry + animation). Under
   each wing, at ~40% span, a short pylon ending in a flat HARDPOINT (a socket plate with two lugs and a small
   status light). The two orange boosters, when attached (`opts.boosters` / `setBoosters(true)`), hang under the
   pylons, parallel to the body, slightly forward of the wing; their own hook/latch blocks (on the booster's top)
   meet the hardpoint. Booster animation for attach/detach: the booster rises the last ~0.4 m into the hardpoint and
   the latch blocks snap (keep it simple). With boosters off, only the clean pylons remain. Boosters ~4.8 m long,
   radius ~0.42 m (as now).
4. **Landing legs**: three legs still, re-placed for the new body (nose leg + two main legs, the mains may move to
   the wing roots for a wider stance). Pads still touch y = 0 exactly with legs down.
5. **userData**: keep every existing field and method (`update`, `setLegsDown`, `setShutters`, `setBoosters`,
   `setNight`, `dispose`, `eyePos`, `lengthMeters`). Set `widthMeters` = wingspan, `widthWithBoostersMeters` = same
   (boosters are now under the wings), and add `wingSpanMeters` and `wingAreaM2` (planform area of both wings,
   counted through the body).
6. Triangle budget: stay under 40k total.

## Reply format (important - saves cost)
Only `<<<<<<< SEARCH` / `=======` / `>>>>>>> REPLACE` blocks, each preceded by `FILE: 36a-wedge-model.js`. Every
SEARCH must be copied EXACTLY from the attached file (whitespace included) and match exactly once; keep each
SEARCH short (a few unique lines). New sections go in as a REPLACE that keeps the SEARCH text and adds the new code
after it. No full-file reprint. Then a 5-line summary and END OF ROUND 19. If you run long, stop after a complete
block and write CONTINUED.
