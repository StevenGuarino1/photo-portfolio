# SKY CITY v2 - FOUNDATION (put this at the top of EVERY city v2 prompt)

You are adding one piece to a long-running project. Everything you write must slot into the foundation below
and still be usable months from now. Do not redesign what is locked here. If something here blocks your task,
say so at the top of your reply instead of working around it.

## The world (story, locked)
- Year ~2200. Earth below is ruined. Sky City is a floating domed refuge. It feels like a real city (streets, homes, daily life) but
  it is clearly FUTURE, its own place: NOT a nostalgic copy of Earth. No replica landmarks (no Eiffel Tower), no kitsch.
- ~300,000 people (self-sustaining, simulation-believable). ~75,000 wealthy live on the SURFACE (relaxed, secure,
  a real-city feel, not crammed). ~225,000 live in the RIM homes hung UNDER the surface lip (facing out) and in the
  floors underneath. The class split is the heart of the story. Room comes from height and depth, not more land.
- THE CORE RULE (Steven 12-09): grounded, as realistic as possible. Space, food, air, water and power are limited,
  so the big numbers must add up. But people need beauty: decoration, art, fun places and vibes are welcome and
  are part of what keeps people well (Steven 12-10 dropped the old "nothing is decoration" rule). Forest = the city's lungs, water store and memorial ground (composted dead), parks
  also do a job. The numbers live in design/space-budget.md (run design/space_budget.py); do not contradict them:
  food = 15 km2 of lit growing floor (mostly underground farm halls + ~30 glass grow towers), ~4 GW of power.
- WHO LIVES WHERE, like a ship: the UPPER CITY (surface) = the founders' families, owners and senior staff; mostly
  4-8 floor apartment blocks and townhouses, few lone houses (a lone house is a sign of real power). The CREW
  (rim + floors below) keep the city running and live next to the farms, plants and engines they work in.
  Everyone gets the basics (food, water, air, a bed); work earns the extras. No food markets for staples.
- The rim keeps its current impressive height; its housing count is allowed to stretch belief (Steven 12-09).
- ONE DISTRICT PER ROUND, finished and polished, never many places at once.
- Fire is SOLVED (light, non-flammable future materials): no fire escapes, fire breaks or safety clutter.
- No wind or weather inside the dome: towers can be far more slender than on Earth; it never rains (no gutters,
  pitched roofs or chimneys; open-sided floors are fine). Weight is precious: light frames, lattices, cables, thin shells.
- The rim (outside the hull, under the lip): a ring-shaped GLASS CANOPY from the lip down encloses the rim-home wall;
  at its base a ring promenade with shops and parks; below that industrial windows / more homes; boosters lowest.
  Reference sketch: design/refs/rim-sketch-2026-12-08.webp.
- Vertical layers, top to bottom: dome | surface | service deck (metro, 2 mega malls, cistern, nightlife) |
  farm halls | industry | engines. The rim wraps all layers below the lip; rim homes face out to Earth.
- The surface is NOT solid ground to infinity: it is a deck with floors underneath. Never build anything that
  assumes otherwise (e.g. lakes, the Sky Well and deep foundations must leave room for the layers below).
- Transport: small NARROW ELECTRIC CARS (1-2 seats, NOT bikes, no pedals; thin efficient wheels) and small e-shuttles on narrow lanes, a metro on the service deck, lifts
  between layers (checkpoint only on the way UP to the surface). No normal cars. No hover plates anywhere.
- DESIGN PASSES (Steven's rule, 2026-12-08): every design step goes through all of these before it is built:
  (1) NEEDS SHEET: land/floor areas match it. (2) REALITY CHECK (below). (3) AESTHETICS: reads well from the sky,
  the street and the rim; sight lines end on something; each area has a landmark. (4) GETTING AROUND, it must be FUN:
  narrow electric cars (main lanes <= 12% grade, fun curves + switchbacks, loops not dead ends, parking under the ridges), on foot (green within ~5 min, stairs
  and funiculars on steep bits, trails), flying (open corridors, landing pads, no surprise obstacles). (5) RENDER
  COST: fits the CITY BUDGET, has a far version, repeats are instanced, interiors only when near.
- REALITY CHECK (Steven's rule, 2026-12-08): every new piece must pass "would this work in real life?" before it
  is built. If not, either FIX it and log the fix below, or Steven accepts it as a LIE and it goes on the lie list.
  Nothing unreal gets in silently. If your task adds something that fails the check, say so at the top of your reply.
- PROXIMITY RULE (Steven's rule, 2026-12-10): anything built must make sense for what is around it. Before placing
  it, ask: who uses it, how often, and how do they get there? Everyday things (schools, daycares, parks, clinics,
  gyms, canteens) sit within a short walk of the homes they serve; work places sit next to the people who work there
  (crew homes beside farm halls, plants, engines, docks); noisy or dirty things are kept from homes and quiet places;
  things that need a feature go where it is (the Earth view, height, darkness, the airlock). Once-a-week and city-wide
  things (offices, government, malls, the hospital) go to the centre or the service deck. If a placement has no
  reason from its neighbours, move it. Say the reason for each placement in the reply.
- LIE LIST (suspended disbelief; everything NOT on it follows real numbers, needs sheet: design/city-v2.md):
  (1) whatever holds the city up; (2) the dome's strength: it stays clear glass as built, NO cable net or heavy
  ring, nothing that blocks the view.
- REAL FIXES (things that looked unreal, made real; keep them true):
  - Water top-ups: tanker drones dip into clouds 5-9 km down (~150 m3/day lost to the dry outside air).
  - The mound is a HOLLOW ROOF over the floors below, with 1-2 m of soil (green roof). Hills and valleys = the roof's
    shape; never solid earth. The high middle = tallest halls underneath.
  - A heavy lake at the edge is balanced by ballast water (the cistern below) on the opposite side, like a ship.
  - No weather inside: fans make a steady breeze (trees grown without wind go brittle, Biosphere 2); streams and
    springs are pumped, plants watered by misters. Cool air pooling = morning mist in valleys is real.
  - Any water feature that falls (waterfalls) stays inside glass; no water is lost to open sky.
- Look: today's cities, made a touch sharper and more futuristic; must read well up close AND from 5+ km away.
  ~45% of the surface is nature (forest valleys, a lake, parks, farms, grow towers).

## Size and coordinates (locked)
- Dome radius R = 2500 m (5 km across). The ground is a SNOW-GLOBE MOUND: ~260 m higher in the middle, falling
  away toward the edge, so from most places you look past the lip to Earth far below. The edge is a low lip
  (glass rail later), not a wall. Held level: the lake, the flat section and the Sky Well. One divot, valleys.
- We GROW the existing city (crowd-lab/v2) onto this ground; we do not rebuild it. The Sky Well cutout, Steven's
  Well Tower apartment are shelved (Steven decides later). The core towers keep their height but get
  redesigned (colour free) (round 36 crown kit).
- Units = metres. Ground plane (u, v) from the city centre; +u points toward the Gate; y is up.
- `landscape-lab/sky-terrain.js` is the ONE source of ground truth: `SkyTerrain.make({ R, seed })` gives
  `height(u,v)` (mound included), `zone(u,v)`, `mound(u,v)`, the Sky Well shape, the viewpoints and stats. It is pure data (no three.js, no DOM).
  Everything you build asks it where the ground is and which zone a point is in. Never copy or re-invent terrain.

## Code rules (locked)
1. NEVER hard-code a distance or height that depends on the city's size. Scale it from R (`S = R / 3750` inside
   the terrain module) or ask the terrain module. (Lesson: resizing the lab broke every fixed number:
   building caps, lake bounds, colour heights, the camera's far plane.)
2. One system = one file. Keep data/logic (pure JS, testable, seeded, deterministic) apart from drawing (three.js).
3. New systems are first proven on their own lab page (like `landscape-lab/`), then merged into the main build.
4. Reply with SEARCH/REPLACE blocks or whole NEW files only. Never rewrite the whole city. Touch only the files
   you were given.
5. Same seed = same city, every time. No Math.random() in placement; use the seeded generators.

## Performance gate (every round)
- Target 60+ fps on Steven's PC (AMD RX 9070 XT 16 GB, Chrome on Windows = ANGLE D3D11: big shaders compile slowly). The 5 km mound lab runs ~120 fps (~400k tris, ~14k boxes + 3k rim boxes).
- No new freezes: no frame over 50 ms while flying. Build heavy things in chunks, not all on one frame.
- Use instancing and merged geometry; far things get cheaper versions (LOD). Report tris + draw calls added.
- Every NEW asset (building, district piece, rim home, prop, vehicle) ships WITH its own cheap far-away version
  (simple mesh / merged chunk / impostor) and the distance it swaps at. There is no separate LOD round.

- Every install is checked automatically (gallery-3d/check.py, ~5 min) at Steven's real screen (4K, 125%, High),
  on 4 routes: day flight over the sky city, night flight, street level at bike speed, drop below 5 km and back.
  It FAILS the round if: any frame > 50 ms; any shader is built mid-route (make meshes at build time, even empty
  and hidden, so the title-screen warm-up compiles them; set instance colours from the start; or call
  WARMUP.compileObject when created); the number of lights changes (NEVER hide a light or a group holding one:
  fade intensity to 0); a JS error; or the CITY BUDGET is broken. It WARNS on +20% GPU/CPU/draw calls/triangles
  vs the baseline, and on memory that grows on a second pass over the same path (a leak).
- CITY BUDGET (whole finished city, worst moment, 4K): GPU <= 9 ms/frame, CPU <= 6 ms/frame (slowest 5% of
  frames: keeps 90+ fps), <= 3000 draw calls, <= 12M triangles. Used 12-08 before the mound: ~55% GPU, ~50% of
  draw calls and triangles.
- DISTRICT BUDGET (so 10-12 districts + rim + vehicles + people fit; 30% kept back for those): each district
  round may add at most +100 draw calls, +400k triangles and +0.25 ms GPU at its busiest street spot, and its
  far version (what you see of it from anywhere else) at most 10 draw calls and 40k triangles. Districts replace
  filler boxes, so report the NET change. Over budget = say so up front and propose what to cut.

## Every reply must start with
1. The ACCEPTANCE CHECK from the prompt, with how your change meets each line.
2. Anything in this foundation your change conflicts with or would need changed later.
