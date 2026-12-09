Round 36: THE CROWN BUILDING KIT (buildings only, on a lab page; no placing in the city yet)

## Why
The crown is the city's middle and highest ground: downtown, seen from everywhere. It sets the look for the whole
city. This round designs its BUILDINGS ONLY, one by one, shown side by side on a lab page so Steven can look at
each and pick. District layout comes in a later round. Quality over quantity: every building finished, with care
for how it looks from the street, from the sky and at night.

## The crown's story (what these buildings are for)
The crown is the city's brain, like the bridge of a ship: it runs air, water, power and the engines. The founders'
families govern from here; senior staff live and work in its towers; the crew ride the big lifts up from below each
morning to work and back down at night. Every building has a real job (FOUNDATION core rule).

## The look (read the FOUNDATION rules on wind, rain, weight, fire)
- Clearly FUTURE and its own place, not a copy of Earth. Calm, elegant, engineered, alive. No neon, no kitsch,
  no sci-fi greebles. One design language across the kit so the crown reads as one place.
- NO WIND: towers are taller and more slender than Earth allows (slenderness 1:12 to 1:25), held by visible
  CABLES / tension rods / exterior lattice frames. Weight is precious: light frames, thin shells, lots of air.
  Usable floors only: no floor plate narrower than ~20 m (lift core + rooms must fit).
- NO RAIN: open-sided floors, roofless terraces, floors that step out into space. Flat working roofs (gardens,
  solar skins, air-scrubber fins). No gutters, pitched roofs, chimneys.
- GLASS, USED WELL (not everywhere): at 18 km up the sun is fierce, so real buildings here would shade their glass.
  Every facade = glass behind a layer of pale vertical FINS / louvres / deep floor-edge overhangs / planting. This
  is the realism AND the beauty: depth, shadow lines, rhythm. Bare glass curtain walls only on a few hero faces.
  Mix of facade surfaces: ~40% glass seen head-on, the rest fins, slab edges, timber soffits, green.
- Colour (one family so the whole crown matches): LIGHT, GLASS, AIR. Clear to faintly warm glass, pale warm-white
  structure and cables, light timber-tone soffits, and lots of living green (planted terraces, roof gardens) as the
  life and colour. Alive and vibrant, not grey. Warm lit windows at night.
- Street level is alive: every building meets the ground with open, glazed, active ground floors (lobbies, cafes,
  shaded seating under overhangs), never blank walls.

## Build these (each its own builder function)
1. CONTROL CENTRE (the bridge): low and wide (~6 floors, ~90 m across), the most important building; a big glass
   control floor on top looking out over the city, always lit at night (calm cool-white: the ONLY cool light).
2. COUNCIL HALL: civic, dignified; a light floating roof on slim columns over an open public hall and steps.
3. CENTRAL LIFT HUB: the city's main vertical link; the big lifts run DOWN through the surface deck to every layer
   below (service deck, farm halls, industry). A ring of 8 large glass lift shafts (cars ~6 x 4 m, 30-40 people)
   around an open central atrium. Above ground the shafts rise ~30 m as clear glass tubes so you watch the cars
   arrive, tied at the top by a light cable-hung ring canopy. BELOW ground the shafts and atrium continue down
   (param depth, show 80 m): the lab shows this as a cutaway under the pad, with a lower boarding platform at the
   bottom, so the shafts clearly go somewhere. A calm, light gate line at the exits on the way UP (the FOUNDATION
   checkpoint). Sits in a round paved plaza piece (~140 m) with planting and seating. Cars move (kit.update(t)).
4. MAIN HOSPITAL: calm, terraced, planted terraces, ~10 floors, a landing pad for medical drones on the roof.
5. THE SPINE: the tallest structure (param height; show 600 m; in the city it will reach the dome glass ~1,100 m):
   a slender lattice mast that carries the dome-repair cranes; small lit lift-pods climb it (kit.update(t)).
6. CROWN TOWERS x3 variants (param height 150-450 m; senior staff homes + offices): (a) cable-stayed glass needle,
   (b) exterior lattice frame with open sky-garden floors every ~10 floors, (c) stacked offset blocks hung from a
   central core. Each variant takes a seed that changes proportions/details, so many can stand together without
   looking copy-pasted.
7. SKY BRIDGE: param between two tower points (light truss tube with a planted walk), for looks and getting around.
8. CROWN MID-RISE (8-14 floors, seeded): the street building between towers: open ground floor, roof garden.

## Technical
- Deliver TWO new files:
  `crown-lab/crown-kit.js`: ES module with NO imports: `export function makeCrownKit(THREE, { seed })` (THREE is
     passed in, so the kit can later be pasted into the game's single-module build). Returns
     { controlCentre(), councilHall(), liftHub(depth), hospital(), spine(h), tower(variant, h, seed),
       skyBridge(a, b), midRise(seed), update(t, nightK) }. Each builder returns a THREE.Group, origin at the
     centre of its ground footprint, with userData.far = a 1-2 mesh cheap version (silhouette kept),
     userData.stats = { tris, drawCalls } and userData.note = 1-2 lines on the design idea.
     Every base extends 8 m below y = 0 (a plinth), so it can later sit on sloped ground.
     Seeded rng only (no Math.random). One shared material set for the whole kit; merge geometry per material.
     Windows: one shared canvas texture + emissive map for night (nightK 0..1 fades them in).
     GLASS = THE SMART CHEAP WAY (this matters most for how good it looks):
       * Tower glass is OPAQUE: MeshStandardMaterial, low roughness, one shared PMREM environment
         (RoomEnvironment) for reflections, plus INTERIOR MAPPING (fake rooms with depth seen through the glass,
         done in the fragment shader from the window grid: back wall, floor, ceiling, seeded room tint; some
         rooms lit at night from a seeded hash). Opaque, so no sorting, full depth, cheap, and it reads as
         real glass with life behind it. Add it with onBeforeCompile and CHAIN any existing onBeforeCompile
         (the game later wraps materials with its own: const prev = m.onBeforeCompile; m.onBeforeCompile =
         (s, r) => { prev && prev(s, r); ...yours }). Use `position`/uv in the vertex stage, not `transformed`
         before <begin_vertex>.
       * Real transparency ONLY where you must see through: lift shafts, the control floor, canopies. Keep
         those few, thin, and depthWrite false.
       * Mullions/fins come from geometry (instanced), not texture, so they cast shadow lines.
     Repeated parts (fins, planters, cable anchors, balcony rails, lift cars) are InstancedMesh.
     Write a small set of shared helpers (floor-slab stack, fin array, cable, planter strip, interior-mapped
     glass band) and build every building from them, so the kit is consistent and the file stays compact.
     No THREE lights inside buildings. No per-frame allocations in update().
  `crown-lab/index.html`: three.js 0.187 via importmap (https://unpkg.com/three@0.187.0/build/three.module.js and
     https://unpkg.com/three@0.187.0/examples/jsm/ for OrbitControls + RoomEnvironment). Lays every building out
     in a row on a flat pale pad, with a 1.8 m person and a 2.5 m narrow car next to each for scale. On screen:
     labels, each building's note and stats, a day/night toggle, a "far versions" toggle, a "spread 3 seeded
     towers of each variant" toggle, and camera buttons: sky view, street eye view (1.7 m), per-building focus.
     Sun + sky light only. Corner readout: fps, total draw calls, total triangles.
- Budget per building near: <= 25k tris, <= 6 draw calls (towers and spine <= 40k). Far version <= 2k tris.
- Units metres, y up. Floor height 3.6 m.

## Priority (if you cannot finish everything at full quality, finish fewer, fully)
Order: helpers + glass material, 6 towers, 3 lift hub, 1 control centre, 5 spine, 8 mid-rise, 2 council, 4
hospital, 7 sky bridge. Stop cleanly and list what is left rather than rushing the rest. Steven prefers 4 great
buildings over 8 thin ones.

## ACCEPTANCE CHECK (answer each line at the top)
1. All 8 builders done and shown on the lab page with stats + notes.
2. Each looks future (slender/cabled/open), not like an Earth copy; no fire escapes or safety clutter.
3. The lift hub's shafts clearly go down below the ground.
4. Day and night both look calm; far versions keep the silhouette; seeded towers look different from each other.
5. Glass: opaque interior-mapped glass on towers; transparency only on the few see-through parts; shading fins.
6. Reality check (FOUNDATION): anything that would not work in real life, listed.

## Format
Each file as `FILE: <path> (NEW)` then the whole file. End with a short summary and END OF ROUND 36.
