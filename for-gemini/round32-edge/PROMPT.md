Round 32: ONE DOME + THE TERRACED SHOULDER (see the Earth from the city)

three.js 0.187. Attached below: `excerpt.js` = the exact code sections involved (each headed with file + line range).
Our src files are CONCATENATED into one module in name order (no import/export; THREE and helpers in scope).
Answer with SEARCH/REPLACE blocks against the excerpt lines only (format at the end). No new files needed.

## What the owner wants (his words, 2026-12-08)
"When you're standing anywhere in the city, you still can't see the earth. The mound isn't aggressive enough."
"The dome stops and meets the ground, then another dome starts on the wall to cover the people there. That
section between the two doesn't need to be there. Why not have one continuous sheet go all the way down to the
boardwalk at the bottom?" He dislikes switchback roads.

## Why you can't see the Earth today (the maths behind this round)
The city floats at 18 km, so the horizon is ~4.3 deg below eye level: Earth is only visible when the edge of the
city is MORE than 4.3 deg below your eye. Today the ground falls only 200 m over 2.5 km: from the Circuit the edge
is ~6.5 deg down (a 2 deg sliver of Earth, hidden by any roof or tree). This round drops the OUTER SHOULDER a
further 120 m in 3 terraces, so from the Circuit the edge is ~13 deg down = a ~9 deg band of Earth (3 deg from the
very middle, ~6 deg halfway out). The inner city (everything inside r ~1700) does not change at all.

## 1. THE LAND: 3 TERRACES (33l-land.js, 33g)
- `C.MH = 320` (was 200), so `C.lipY = -320`. The rim, hull, airlock pad and dome all hang from C.lipY already;
  check every one of them follows (no leftover -200 / RG-based numbers). Keep the dome top where it is:
  `C.domeH = 1420` (was 1300).
- In `rawHeightRT` add the terrace drop and start the valley/noise fade earlier:
  ```js
  const STEPS = [[0.69, 40], [0.82, 40], [0.93, 40]];               // terrace edge (t) and drop (m)
  let terr = 0; for (const [c, dd] of STEPS) terr -= dd * ss(c - 0.008, c + 0.008, t);
  let h = -200 * Math.pow(Math.max(0, t), 1.7) + terr;               // lip = -320
  const EDGE = 1 - ss(0.80, 0.985, t);                               // was ss(0.9, 0.985, t)
  ```
  Everything else in the port stays. Each step is a 40 m drop over ~40 m; the land between steps is a gently
  sloping terrace. The valleys now meet the edge at the lip's height (no notch, the rim keeps its shape) and
  their floors keep falling toward the edge except two short ~5% rises (forest, lake) near t 0.86-0.92.
- NEW selfTest values for rawHeight (zones unchanged, keep the zone names already in the test):
  [1600, 0, -88.49], [2200, 300, -242.73], [-1500, -200, -138.32], [-2300, 40, -265.08], [-2000, 600, -243.82],
  [200, 1700, -161.12], [150, 2300, -268.58], [-400, -1700, -178.49], [500, -2200, -265.55], [1200, -1200, -101.93],
  [-1600, -1600, -250.56], [-2480, 0, -317.29], [0, 2490, -318.64], [1500, 1400, -203.49]
  plus two new points with zone checks skipped: [2490, 0, -318.64], [1000, 0, -44.06]. Tolerance 0.05 m.
- Expose `land.terraceStep(u, v)` -> `null` or `{ top, bottom }` (the street heights above and below) when the
  point lies in a step band (|t - c| < 0.012 for a step c), so buildings can step down it (section 3).

## 2. THE LAKES = 3 OF THE TERRACES
Basins now sit BETWEEN the steps and each dam IS the terrace wall below it (replace LAKE_BOUNDS + levels):
- basin 0: t 0.56-0.682, level -127.7, dam at t 0.682 (crest -125.7); its outer face drops into step 0.69.
- basin 1: t 0.698-0.812, level -200.1, dam at t 0.812 (crest -198.1); outer face drops into step 0.82.
- basin 2 (THE INFINITY LAKE): t 0.828-0.922, level -255.0, a 12 m dam at t 0.922 (crest -253.0); beyond it the
  step at 0.93 drops to the outer strip, so from its shore the water seems to pour off the edge of the world.
  (Its overflow = the waterfall down the inside of the dome glass to the promenade, a LATER round: leave a clear
  ~60 m wide gap in the rim's promenade trees/benches below the lake axis for it.)
- Keep the embankment rule (no leaks) and the cascades down each dam face. Forest and farm STREAMS now meet the
  steps too: where a stream crosses a step, add a cascade card (same material) down the step face. Streams still
  only flow downhill and end in their pools.

## 3. BUILDINGS AND STREETS ON THE TERRACES (33z-zones.js)
- STEP BUILDINGS: a box whose footprint touches a step band gets its ROOF at the upper street height
  (terraceStep().top, + at most 1 floor) and its base at the lower street, so the step is filled with buildings
  stepping down like Monaco / Genoa and nothing sticks up into the views from the street above. Elsewhere the
  height rules stay (dense 6-10, homes 4-6, villas 2-3, civic 3-6 floors). Vary the rows slightly so the rings are
  less regular from above (the owner found them samey): jitter each ring's radius a few metres per arc segment
  and let block length vary 0.7-1.3x.
- NO SWITCHBACKS. Car lanes stay off the steep parts:
  - The 3 ridge lanes run from the crown only to the FIRST step (t ~0.68); they end at a small turning plaza.
  - Each terrace gets a short CAR STREET along the contour on each ridge (an arc inside the city zones; it does
    not cross valleys). Cars reach it from INSIDE the hollow hill: a tunnel portal (dark arch in the step face,
    ~10 m wide, 6 m tall) at each street's end. Ramps inside are not modelled.
  - People go down the steps by a STAIR-STREET + a small FUNICULAR (an inclined glass car on a rail, animated
    in the vertex shader like the rim lifts) on each ridge spine, from the first step down to the lip path.
  - THE ARRIVAL: replace the east boulevard's outer part with a GLASS FUNICULAR from the airlock block straight up
    the east ridge spine to the boulevard's end at the first step (2 cars, one up one down, cityU.uTime).
- Move markers off the steps: landing pads to r 1900 (th 100 / 230 / 300 compass, same conversion), and any
  marker/box/tree whose spot lies in a step band slides inward to the terrace above.

## 4. ONE CONTINUOUS DOME (33g dome section + 33r-rim.js canopy)
- The main dome becomes one sheet from the top, past the edge, down to the promenade:
  - main dome radius RG + 45 with its EQUATOR at lipY - 50 (in the dome block: the Proxy gives R = RG + 45,
    domeG.position.y = C.lipY - 50, domeG.scale.y = (C.domeH + 50) / (RG + 45 - 1.5)). At the lip's height the
    glass is ~43 m outside the edge: the lip becomes a railed balcony looking straight down past the rim homes'
    balconies to the promenade 150 m below (the class split in one view).
  - the rim canopy (evalCanopy) becomes the LOWER HALF of the same sheet: from (RG + 45, lipY - 50) with a
    vertical tangent, curving in to (RG + PROM_W, yProm). One smooth surface, same glass look as the dome.
  - remove the canopy's top spring seam (it no longer meets the wall); keep one glowing line along the dome's
    EQUATOR (lipY - 50) and the foot seam at the promenade.
- A low glass RAIL along the lip (1.1 m) all the way round; at each lookout terrace a wider railed balcony.
- The 32 fins stay as the walls between the rim neighbourhoods below the lip (their top edge follows the new
  canopy profile). EMERGENCY SEAL (real fix, not a lie): a thin folded shutter strip along the underside of the
  lip edge (dark metal band 2 m tall), which in a dome breach unrolls to seal the surface from the rim. Just the
  folded strip for now.
- THE AIRLOCK PAD would now sit half inside the glass: move it out to padU = C.RG + 80 and run a short glass
  TUBE (6 m round, 4 m inside) from the airlock block through the dome sheet to the pad; the dome sheet gets a
  neat round collar where the tube passes.

## Do NOT
- Change anything inside r ~1700 (the kept zone, Downtown, Sky Well, apartment, Circuit) except what follows
  from lipY automatically.
- Add any THREE light; hide/show anything holding one; Math.random() in placement; per-frame allocations; shaders
  built after the title screen.
- Build the waterfall, the funicular interiors, the inside ramps, frost, sound (later rounds).

## Budget
At most +60 draw calls, +300k triangles, +0.3 ms GPU at the worst spot (on a terrace looking out at Earth).
The dome stays the same number of meshes (just bigger + one more lower ring). Report the numbers.

## ACCEPTANCE CHECK (answer each line at the top of your reply)
1. selfTest passes with the new values; lip = -320 all round; the inner city (r < 1700) heights unchanged.
2. From the Circuit at eye height, the edge is >= 12 deg below the eye on all 3 ridges (report the 3 angles),
   and no box roof rises above the sightline from the street on the terrace above it.
3. No car lane steeper than 12% anywhere; no switchback; terraces reached by tunnel portals; funiculars + stairs.
4. The 3 lakes sit on terraces, dams are the terrace walls, water flat and never leaking; streams cascade at steps.
5. One continuous dome sheet from top to promenade, ~43 m gap at the lip, lip rail, equator glow line; no gap
   or seam between dome and canopy; airlock tube + pad clear of the glass.
6. Rim, hull, pad and dome all followed the new lipY; hull clearance minimum reported (>= 14 m).
7. No light added; no shader compiled mid-flight; no frame > 50 ms; budget numbers given.

## Format for edits
```
FILE: 33z-zones.js
<<<<<<< SEARCH
(exact lines copied from the excerpt, keep the indentation)
=======
(replacement)
>>>>>>> REPLACE
```
One block per change; keep each SEARCH small (just enough lines to be unique). SEARCH must match the excerpt
exactly. Then a short summary with the numbers and 3 camera spots (the Circuit looking out at Earth, the lip rail
looking down at the promenade, the infinity lake shore). End with END OF ROUND 32.
