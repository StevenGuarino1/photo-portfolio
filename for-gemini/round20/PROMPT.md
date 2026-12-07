Round 20: beefier re-entry shutters, a lighter canopy frame for Variant B, and a dorsal docking port - SEARCH/REPLACE only

Attached: `36a-excerpt.js` - EXCERPTS (verbatim, with their real line numbers in comments) of `36a-wedge-model.js`,
the procedural three.js 0.187 model `buildWedge(variant, opts)` you built in rounds 16 and 19 (small lifting-body
shuttle, 6.2 m long, 2.16 m body, 8.5 m swept wings, nose = +Z, origin on the ground). Only these parts are relevant.
The cockpit INTERIOR (section 7) stays exactly as it is.

## 1. Beef up the re-entry shutters (section 9)
They read thin and flimsy. Make them armoured: thicker plates (~6-8 cm), built from rows of dark ceramic heat-shield
tiles on a riveted steel backing frame, a raised rim around each plate, two heavy hinge knuckles per plate with a
visible hinge pin and a small hydraulic ram that extends/retracts with the animation, scorch/wear tint toward the
leading edge. When closed they should fully cover the chin windows and lower nose glass with overlapping edges (no
gaps), and look like they could take re-entry heat. Keep the same open/close animation hooks (state.shuttersOpen /
setShutters) so the existing animation code keeps working; if you add the rams, drive them from the same shutter
angle.

## 2. Variant B canopy frame (section 8, Variant B only)
The owner likes Variant B's faceted multi-pane GLASS, but not its thick, heavy, square metal borders. Keep B's
facets and glass, but replace the frame with Variant A's style: thin CURVED tubular struts (round cross-section,
following the glass edges), lighter (a pale brushed-steel or warm cream-grey, not dark), and SPARSER - drop roughly
half of the mullions, keep only the ones that carry a facet seam the eye needs. Bolted joints as small round
nodes where struts meet. Leave Variants A and C unchanged. Make Variant B the default variant
(`buildWedge(variant = 'B', ...)`).

## 3. Dorsal docking port (new)
For docking with larger ships later: a docking collar + hatch on the TOP of the body, on the dorsal spine directly
behind the canopy (in front of the twin fuel tanks). ~0.95 m outer diameter, ~0.8 m clear hatch:
- a squat cylindrical collar rising ~0.25 m from the hull, with a machined androgynous docking ring on top (three
  alignment guide petals + latch hooks between them), a rubber-black seal ring, and a round domed hatch lid with a
  wheel handle, recessed in the collar;
- small details: two red docking lights, a docking target (cross-hair plate) beside it, hazard stripes on the collar
  base, a few bolts.
- Move the twin dorsal fuel tanks (section 10) aft as needed (~0.5-0.6 m) so nothing overlaps; move their feed lines
  and cradles with them.
- Export `root.userData.dockPort = { position: THREE.Vector3, normal: THREE.Vector3 }` in the group's local space
  (centre of the hatch top face, normal pointing up) for later docking code. (Section 19 / root.userData is not in
  the excerpt: add a separate small SEARCH/REPLACE that inserts `dockPort,` right after the line `eyePos,` inside
  `root.userData = {` - that line exists exactly once, indented 8 spaces: `        eyePos,`.)

## Rules
- Reuse the shared materials in `M` (add at most two new ones in the M block if truly needed, e.g. a pale strut
  steel). Put new geometry into the existing merge buckets (bMetal, bDark, bHull, bHeat, ...) where possible.
- Triangle budget: the whole model must stay under 40k (it's ~23k now).

## Reply format (important - saves cost)
Only `<<<<<<< SEARCH` / `=======` / `>>>>>>> REPLACE` blocks, each preceded by `FILE: 36a-wedge-model.js` (the real
file name, even though you only see an excerpt). Every SEARCH must be copied EXACTLY from the excerpt (whitespace
included), be short (a few unique lines), and match exactly once in the real file. No full-file reprint. Then a
5-line summary and END OF ROUND 20. If you run long, stop after a complete block and write CONTINUED.
