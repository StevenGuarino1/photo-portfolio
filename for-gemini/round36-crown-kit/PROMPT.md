Round 36: THE CROWN BUILDING KIT (buildings only, on a lab page; no placing in the city yet)

## Why
The crown is the city's middle and highest ground: downtown, seen from everywhere. It sets the look for the whole
city. This round designs its BUILDINGS ONLY, one by one, shown side by side on a lab page so Steven can look at
each and pick. Layout of the district comes in a later round. Quality over quantity: each building finished.

## The crown's story (what these buildings are)
The crown is the city's brain, like the bridge of a ship: it runs air, water, power and the engines. The founders'
families govern from here; the crew ride the big lifts up from below each morning to work and down at night.

## The look (read the FOUNDATION rules on wind, rain, weight, fire)
- Clearly FUTURE and its own place, not a copy of Earth. Calm, elegant, engineered. No neon, no kitsch.
- NO WIND: towers are taller and more slender than Earth allows (slenderness up to ~1:25), held by visible
  CABLES / tension rods / exterior lattice frames. Weight is precious: light frames, thin shells, lots of air.
- NO RAIN: open-sided floors, roofless terraces, floors that step out into space. Flat working roofs (gardens,
  solar skins, air-scrubber fins).
- Colour (one family so the whole crown matches): LIGHT, GLASS, AIR. Clear to faintly warm glass, pale warm-white
  structure and cables, light timber-tone soffits, and lots of living green (planted terraces, roof gardens) as the
  life and colour. Alive and vibrant, not grey; no blue tint required. Warm lit windows at night.

## Build these (each its own builder function)
1. CONTROL CENTRE (the bridge): low and wide (~6 floors, ~90 m across), the most important building; a big glass
   control floor on top looking out, always lit at night (calm cool-white, the only cool light).
2. COUNCIL HALL: civic, dignified; a light floating roof on slim columns over an open hall.
3. CENTRAL LIFT HUB: the city's main vertical link; the big lifts run DOWN through the surface deck to every layer
   below (service deck, farm halls, industry). Design: a ring of 8 large glass lift shafts (cars ~6 x 4 m, 30-40
   people) around an open central atrium. Above ground the shafts rise ~30 m as clear glass tubes so you watch
   the cars arrive, tied together at the top by a light cable-hung ring canopy. BELOW ground the shafts and atrium
   continue down (param depth, show 80 m): the lab shows this as a cutaway under the pad, with a lower boarding
   platform at the bottom, so the shafts clearly go somewhere. A calm, light gate line at the exits on the way UP
   (the FOUNDATION's checkpoint). Sits in a round paved plaza piece (~140 m) with planting and seating.
   Lift cars move up and down (export update(t) on the kit for this).
4. MAIN HOSPITAL: calm, terraced, planted terraces, ~10 floors.
5. THE SPINE: the tallest tower (param height, show at 600 m): a slender lattice mast that carries the dome-repair
   cranes; small climbing lift-pods with lights.
6. CROWN TOWERS x3 variants (param height 150-450 m): (a) cable-stayed glass needle, (b) exterior lattice frame
   with open sky-garden floors every ~10 floors, (c) stacked offset blocks hung from a central core.
7. SKY BRIDGE: param between two tower points (light truss tube), for looks, not fire safety.
8. CROWN MID-RISE (8-14 floors): the street-level building between towers: open ground floor, roof garden.

## Technical
- Deliver TWO new files:
  `crown-lab/crown-kit.js`: ES module, `export function makeCrownKit(THREE, { seed })` returning
     { controlCentre(), councilHall(), liftHub(), hospital(), spine(h), tower(variant, h, seed), skyBridge(a, b),
       midRise(seed), update(t) } each returning a THREE.Group with userData.far = a 1-2 mesh cheap version, plus
       userData.stats = { tris, drawCalls }. Seeded rng only (no Math.random). Shared materials (one set for the kit).
       Windows: one shared canvas texture + emissive for night. No THREE lights inside buildings.
  `crown-lab/index.html`: three.js 0.187 via importmap (https://unpkg.com/three@0.187.0/build/three.module.js and
     its examples/jsm/ for OrbitControls). Lays every building out in a row on a flat pale pad, with labels,
     a day/night toggle, a "far versions" toggle, and the stats per building on screen. Sun + sky light only.
- Budget per building near: <= 25k tris, <= 6 draw calls (towers <= 40k). Far version <= 2k tris.
- Units metres, y up. Floor height 3.6 m.

## ACCEPTANCE CHECK (answer each line at the top)
1. All 8 builders done and shown on the lab page with stats.
2. Each looks future (slender/cabled/open), not like an Earth copy; no fire escapes or safety clutter.
3. Day and night both look calm; far versions keep the silhouette.

## Format
Each file as `FILE: <path> (NEW)` then the whole file. End with a short summary and END OF ROUND 36.
