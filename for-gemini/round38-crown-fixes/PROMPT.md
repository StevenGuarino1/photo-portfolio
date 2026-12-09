Round 38: CROWN KIT FIXES from Steven's walk-through (no new buildings)

Attached: the current crown-lab/crown-kit.js and crown-lab/index.html (rounds 36-37 + a small Claude edit), and
Steven's screenshots if he attached them. Fix every point. Same rules and budgets as before.

## Fixes
1. SKY GARDENS (tower B, and any open garden floor): too cramped. Make each open garden band 3 floors tall (~10.8 m)
   so people have headroom and trees can grow full height. Trees sit in real planter beds with soil, trunks visible.
2. FRAMING MUST NOT BLOCK THE VIEW. Inside the sky gardens and open terraces you must be able to look out freely:
   no diagonal braces, cables or outrigger arms crossing the garden openings or passing in front of / through glass.
   At garden bands keep only slim corner columns (+ glass balustrade). Diagonals only across enclosed floors. Check
   every tower variant for struts or cables that pierce glass or float; route them cleanly or remove them.
   The timber box inside the sky garden reads as a crate: make the core there a slim, elegant glazed lift core.
3. LIFT HUB CARS: real cars, not plain boxes. Each car = a glass cabin with a slim pale frame (corner posts, roof,
   floor slab), warm interior light, hung from visible hoist cables running up to a machine head at the top of its
   shaft. People come later.
4. SPINE PODS: no cable. Use what makes sense for a 600-1,100 m mast: rack-and-pinion climbers on a vertical rail
   on each spine face (like construction hoists), the rail visible, pods as small glass-and-frame cabins.
5. COLOUR: round 37 went too dark; round 36 was a touch too light / colourless. Go between: glass mid blue-grey,
   clearly reflective (sky visible in it), not near-black; structure warm light stone; keep the timber and the
   richer greens. Night stays as round 37 (it is good).
6. TREES: the diamond-shaped crowns look cheap and on the council hall roof they float. Rebuild the tree helper:
   rounder multi-lobe crowns (3-5 low-poly lumps), a visible trunk, slight size/colour variation, ALWAYS standing
   in a planter bed or soil (no tree without ground under it). Keep it cheap (same budgets).
7. FAR VERSIONS (LOD) don't look like the buildings (e.g. tower B far = grey checker block with bright green rings).
   Rebuild every far version so from 1-3 km it reads as the same building: same silhouette, same colours/glass
   look, garden bands as dark recesses with a green top, cables/masts kept as thin lines where they define the shape.
   Add a lab toggle "near | far side by side" that shows each building's far version next to its near version.
8. ROOMS ARE EMPTY up close. Add furniture CUT-OUTS to the interior-mapping shader: one or two flat layers inside
   each room (~1.5 m and ~3 m behind the glass) drawn from ONE shared canvas atlas (desks + chairs, sofa + lamp,
   shelves, plants, a meeting table, a bed; some rooms nearly empty). Each room picks a seeded set; silhouettes are
   lit warm at night in lit rooms, soft by day. No people yet. Still one draw call, opaque, cheap.

## Notes
- Hoist cables follow the moving cars: one instanced cable per car, its length/scale updated in update(t) (no
  per-frame allocations). Pods on the spine move along their rail the same way.
- Furniture atlas: one 1024 px canvas, ~8 cells, simple clean silhouettes in the kit's palette (no clutter).
- Taller sky gardens must NOT make towers taller: keep each tower's total height h; fewer enclosed floors instead.
- Keep builder signatures, layout, budgets and the chained onBeforeCompile. Bump customProgramCacheKey.

## Priority (if you can't finish all at full quality, finish fewer, fully, and list what's left)
2 framing, 1 sky gardens, 6 trees, 5 colour, 3 lift cars, 4 spine pods, 8 furniture, 7 far versions.

## Format
SEARCH/REPLACE blocks (FILE / <<<<<<< SEARCH / ======= / >>>>>>> REPLACE, SEARCH copied exactly) against the
attached files. If more than ~40% of crown-kit.js changes, send it whole instead (FILE: crown-lab/crown-kit.js
(WHOLE) then the full file). Start with an acceptance line per fix. END OF ROUND 38.
