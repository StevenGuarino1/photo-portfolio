Round 41: STRUCTURE, "THE TENT POLE + LIFT CORES" (spine() rebuilt, new liftCore() helper)

Attached: the current crown-lab/crown-kit.js and crown-lab/index.html (your round 40, installed and passing:
clips 0, 120 fps at 4K). Two jobs. Touch nothing else except what these need. Do not change any other building's
look.

## Job 1: THE SPINE IS THE DOME'S TENT POLE (rebuild spine(h))
Story: the Spine is not a decoration or a tower with rooms. It is the city's main mast: it holds up the crown of
the dome and carries the city's vital lines from the decks below up to the dome. Everyone can see it from
anywhere, so it is the city's main landmark.
1. HEIGHT: spine(h) now reaches the dome. In the game the dome's underside is ~1100 m above the crown ground, so the
   lab builds spine(1100). It must still work for any h from 600 to 1300 (scale from h, no fixed heights).
2. TOP = DOME CROWN HUB: at y = h the mast meets the glass in a light crown hub: a ring ~50-80 m across with slim
   radial spokes pressing up into the glass (like the hub of an umbrella / the top of a tent pole). FOUNDATION lie
   list: the dome stays clear glass, NO cable net or heavy ring, so keep the hub small, slim and pale. In the lab,
   show a small curved patch of clear dome glass (~200 m across, matClearGlass) sitting on the hub so it reads.
3. WHAT IT CARRIES (visible, real, not rooms): bundled vertical trunks running the full height inside/along the
   lattice: 2-3 big AIR DUCTS (the dome's air circulation; at the top, a ring of large slow FANS just under the
   hub, animated in update() with no allocations), POWER + DATA trunks (slimmer, darker), a WATER riser (to the
   misters). Group them in tidy bundles with clamp rings every ~20-30 m. No offices, no lit room glass up the mast.
4. KEEP what works: the triangular tapering lattice, the outrigger rings + guy cables, the rack-and-pinion rails
   with climbing pods (they are now the maintenance access to the fans and hub), the glass engineering hall at the
   base (that is where people work). The dome-repair cranes move to the hub: 2 slim jib cranes hung under the
   crown ring that can reach the glass.
5. BASE: the trunks visibly dive down into the deck through the plinth (the city's decks are below; a lit cutaway
   slot or open shaft around the base so you can see them go down, like the Lift Hub cutaway).
6. FAR VERSION: keeps the tall slim silhouette, the crown hub and the fan ring (fans can be static in far).
   Spine far budget may go up to 3k tris (it is seen from 5 km).
7. NIGHT = THE CITY'S HEARTBEAT (the cool part): the tent pole must read at night from 5 km as a quiet sign of
   life, not a dark stick. (a) Small warm marker lights (emissive pips) around the hub ring and each outrigger
   ring. (b) Warm light pulses travelling slowly UP the data/power trunks: ~40-60 small instanced pips moving in
   update() (no allocations), spaced so the mast looks like it is breathing. (c) The hub's underside and fan
   housings glow faintly warm. All emissive, no lights; Control Centre stays the only cool-white light. Day: calm,
   pale, engineered; the pulses can be invisible by day (scale with nightK).

## Job 2: liftCore() (reusable lift core, used in the Lattice tower's sky gardens first)
Steven: "the core in the sky garden should be an elevator; exit door on every floor."
1. New helper liftCore(buckets, cx, cz, rotY, y0, y1, opts) that any builder can call: a slim core with 2-4 lift
   doors per stop (pale frame, timber or bronze door leaf, lit floor indicator strip above each door), a narrow
   lobby strip in front of the doors, a separate stair/exit door on every floor, and glass where it faces a
   garden (so you can see the cars move at night: warm cabin glow, reuse matCarCabin style, static is fine).
2. Use it in tower 'b' (Lattice): the core inside each 3-floor sky garden becomes a liftCore with doors facing the
   garden walk, one stop per sky garden. Keep the light stone ceilings and the plantTree obstacles (register the
   core + lobby strip as obstacles; clips must stay 0).
3. Keep it cheap: doors and indicators instanced or merged; no new draw calls per building beyond the existing
   budget (<= 6 near).

## Rules
Same as before (FOUNDATION; budgets: <= 25k tris near / <= 6 draw calls per building, Spine near may go to 40k;
far <= 2k tris, 1-2 draw calls, Spine far <= 3k; no lights; chained onBeforeCompile; no per-frame allocations;
deterministic). Every tree/shrub through plantTree with obstacles registered; kit.report() clips must stay 0.
Lab: the Spine entry builds spine(1100) with its dome glass patch; its camera frames the whole height. Label
"5. The Spine (1100 m)". Add two camera buttons with THESE ids (the screenshot script clicks them, day and night):
  id="btn-hub"       "Spine Hub": looks up at the crown hub, fans and glass from ~60 m below and to the side.
  id="btn-skygarden" "Sky Garden": eye level (1.7 m) inside the lowest Lattice sky garden, facing the lift doors.

## Extra detail (so it reads right first time)
- Fans: 6-8 fans, each ~12-18 m across, in a ring just under the hub, turning slowly (a few rpm); slim pale
  housings, dark blades. Trunks: air ducts ~3-4 m wide, power/data ~0.8-1.2 m, water ~1 m; pale, mid-grey, dark.
- The mast carries the dome load, so it must not look spindly near the top: chords stay strong up to the hub,
  the hub spokes look like they push UP into the glass (not hang from it).
- Spine near view must stay smooth at 1100 m: merge the lattice; instance repeated clamps, fan blades, doors.
- Lift doors: 1.1 m wide x 2.3 m tall; indicator strip glows warm at night (emissive, no lights).
- Reality: the hub presses on the glass but is NOT a cable net or heavy ring (lie list stays true); the pulses are
  real (status lights on live trunks). Say at the top if anything here fails the reality check.

## Format (STRICT: Steven installs your reply with a script, no human fixes it)
- For each WHOLE function you replace or add (spine, liftCore, any new helper): write a line
  `FUNCTION: name` then ONE ```js fence holding the complete `function name(...) { ... }` (2-space indent, at the
  same level as the other builders inside makeCrownKit). New helpers go in as FUNCTION blocks too.
- For small changes (tower 'b', the returned kit object, update(), index.html): `FILE: crown-lab/crown-kit.js` or
  `FILE: crown-lab/index.html`, then <<<<<<< SEARCH / ======= / >>>>>>> REPLACE blocks. Keep each SEARCH short
  (3-12 lines) and copied EXACTLY from the attached files, unique in the file. Never put a SEARCH inside a FUNCTION.
- Do not rename anything that exists. Do not touch other buildings.
- Start with acceptance lines (incl. kit.report() numbers, near/far tris for spine and tower b). End with the line
  END OF ROUND 41.
