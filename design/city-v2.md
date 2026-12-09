# Sky City v2 - living design doc

One place for every decision. Written DURING the talk. Gemini prompts are cut from this file.
Backup of the starting city: localhost:8000/crowd-lab/origins/ + git tag city-origins-2026-12-07.

## Story (decided 2026-12-07)
- 12-09 UPDATE: grounded realism is the core rule; numbers in space-budget.md (300k: 75k upper city, 225k crew). See FOUNDATION.md.
- 12-09: future spin, not a copy of Earth (no replica landmarks). Rim height stays as is (housing may stretch belief). One district per round, polished; scale and move things later.
- Earth went to waste. The dome city is a refuge and a memory / celebration of today's cities.
- Top of the dome = where the wealthy live: relaxed, secure, private, real-city feel, NOT crammed.
  Maybe one of many floating cities.
- Poorer people live underneath, in the rim 'thruster' and in the cutout walls.
- Industry goes underground (later).

## Keep
- Blue tall centre skyscrapers - size them UP into a mega-city core ('tens of billions').
- Building style (great up close) - a touch sharper / more futuristic, and must read better from far.
- Steven's apartment district + the Sky Well cutout (both get an overhaul).
- Hills - exaggerate a bit, continuous with valleys. Keep ONE flat section. Keep the divot near the old industrial district.

## Remove
- Filler districts: plain-roads district, oil tanks, smokestacks, the 'sun' power district.

## Agreed
- Cliff villas (Amalfi / Santorini terraces) in the Sky Well walls.
- Forest valleys.
- Sightlines: from anywhere you should see something cool in the distance.

## Scale - WORKING SIZE 2026-12-07: radius 6 km (Steven: 3.75 km too small)
- Original: radius 1,500 m (3 km across, ~7 km2), 7,234 buildings, dome at 18 km altitude.
- Round 26 landscape lab: radius 3,750 m (7.5 km across, ~44 km2). Steven flew it: doesn't like it, too small.
- NOW: radius 6,000 m = 12 km across = ~113 km2 = 16x the original, ~2.5x round 26, a bit bigger than GTA V's map.
- Crossing: ~7 min at 100 km/h, ~20 min by cart (~35 km/h) -> the metro matters.
- Rough land budget (113 km2): mega-tower core ~5 | 8-12 neighbourhoods for the 250k rich ~25 (~10k/km2) |
  farms + grow towers ~10 | forest, lake, valleys, parks ~50 (~45%) | 2 villages + 1-2 estates ~5 |
  rim band for the 750k (~500 m deep ring) ~18.
- Rule: the extra land is countryside, not more city (buildings stay ~30k-ish). Far dome wall must still read
  (light haze, bold ribs/crown).
- Must come first: freeze fix + far-distance LOD (terrain chunks + building stand-ins). Float precision fine.

## Gemini rounds
- Round 26 (landscape lab) SENT 2026-12-07: for-gemini/round26-landscape/ (PROMPT.md, excerpt, FULL-PASTE.txt).
  New sky-terrain.js (pure height/zone functions, R = 3,750) + landscape-lab.html (fly cam, keys 1-6 viewpoints,
  Z zones, B placeholder buildings, O old-size ring, perf HUD). Acceptance checks are in the prompt.
- Round 26 BACK 2026-12-07: playable at localhost:8000/landscape-lab/ (reply in round26-landscape/reply/).
  Checks: no console errors; green 35% (forest 28, lake 3, park 4); flat 0.22% slope; heights -378..228 m;
  pure/deterministic; core towers visible from all 6 viewpoints. FAIL: 0.3% of land >35 deg (crease on the
  western 'Cloudspine' ridge, max 47 deg). Frame-time gate not yet checked in a visible window.
  Zones: core 16%, city 31%, forest 28%, lake 3%, park 4%, flat 7%, well 1%, rim 9%.

## Bigger than 2.5x? (open, 2026-12-07)
- Steven asked; Claude: up to ~4x wide (~12 km) is fine IF the extra land is countryside, not more city
  (same ~30k buildings). Needs chunked terrain LOD + building LOD (needed anyway).
- Steven: farms would be cool. The far dome wall should NOT vanish in haze: keep haze light, make ribs/crown
  bold enough to read 10-15 km away.
- Countryside ideas on the table (Claude's ranked list, nothing picked yet): terraced farms (rice terraces /
  vineyards), aqueduct + river with waterfalls, glowing greenhouse/vertical-farm towers, villages and estates
  with a scenic train loop, pastures with animals, seed vault / Earth archive, orchards, lake fishery docks.

## Steven's calls after flying round 26 (2026-12-07)
- Go a REALISTIC route. Bigger, so buildings can spread out: it still feels too dense; every mound has a pile
  of buildings on it. Split the city into separate neighbourhoods with green between them.
- The RIM = the booster that holds the city up = overcrowded pile of houses where the poor live (not horrific).
  Steven will send a reference picture.
- YES: tall glass grow towers glowing pink/purple at night (feeding a lot of people). Forest = the dome's air.
- NO: Roman aqueduct, lots of villages. Instead: a couple of nice villages + 1-2 grand estates (the 'king').

## Systems the dome needs (Claude's draft 2026-12-07, for discussion)
Assumption: ~1 million people (~250k wealthy on top, ~750k in the rim and below). Underground = as big as the
surface, several levels. Rough shares; nothing decided.
- FOOD (biggest system). Real closed-loop studies need ~40-50 m2 of lit growing area per person: for 1M people
  that is more than the whole surface, so food MUST stack. Grow towers (above, glow pink at night) + farm halls
  (underground, many levels, LED) + sunlit terraces/orchards (above, showpiece). Protein: fish tanks, cultured
  meat vats (underground). Near: water and recycling.
- AIR. Crops already make most of the oxygen. Forest = the big backup lung and stabiliser + rain cycle + cooling.
  Air plants (CO2 scrubbers, fans, ducts) underground with vent stacks showing on the surface.
- WATER. Lake = main reservoir (above). Cisterns + treatment/recycling plant underground, under the lake.
- WASTE / RECYCLING. Sewage -> farm fertiliser, trash -> raw material. Underground, next to farm halls and
  industry, far from the rich.
- POWER. Reactor deep under the centre, small footprint. Solar film on the dome as backup.
- LIFT / BOOSTER. The engines in the rim + underside that hold the city up. Rim slum = the workers who run it.
- HEAT. Everything makes heat; radiator fins on the underside and outside the rim (visible from outside).
- INDUSTRY. Fabrication, metalwork, repair. Mostly underground near the rim (workers) with freight lifts.
- TRANSPORT. Metro + freight tunnels below; roads/trams above; craft ports + cargo docks at the Gate / rim.
- STORAGE. Warehouses, seed vault, spare parts: underground.
- DATA CENTRES. Underground; their heat warms the farm halls.
- SERVICES. Hospitals, schools, security, government (palace/estate), markets, offices (finance in the core).
- SECURITY LINE. Gates/checkpoints between the rim slum and the top (story beat).
- DOME UPKEEP. Glass-repair gantries/drones riding the ribs.
- MEMORY / CULTURE. Earth Memorial, museums, parks (above).
Above-ground PRODUCTIVE districts: grow-tower farm district, terraced farms, Gate port + cargo, finance core,
research/university campus, light industry by the rim with freight lifts.

## Review: towers, population, size (Claude 2026-12-07)
- Grow towers are NOT crazy: ~45 m2 growing area/person x 1M = ~45 km2; stacked 30 floors = ~1.5 km2 of
  footprint. Real catch = power: all-LED calories ~10 GW (10 big reactors) + that much heat. Story fix: the
  city floats above the weather in strong sun, so towers are glass + mirrors, sunlit by day, LED only at night
  (the pink glow). Underground halls are LED-only (leafy greens, fish, cultured meat).
- Population 1M is plausible (top 250k on ~25 km2 = ~10k/km2, a calm European city; rim = Kowloon-dense).
  It's a story number only: no game simulates 1M people. Plan: simulate a few hundred to a few thousand
  people near the player, spawn/despawn around you; far away = window lights + traffic lights.
- Size limit is NOT physics (car/glider physics only touch nearby things; float precision fine to ~10 km).
  Real limits: on-screen detail (LOD/impostors), city build time at load, and filling it with interesting stuff.
- Radius 5 km = 10 km across = ~78 km2 = about the size of GTA V's whole map. Plus the underground.
  Driving across at 100 km/h = ~6 min. Bigger than this mostly adds empty land.
- Performance floor: 60 fps at 1080p on the second PC (GTX 1080 Ti, on the LAN) = add it to the gate.

## Claude's improvements (proposed 2026-12-07, not decided)
1. Sky Well = the city's cross-section: walls show the layers going down (villas on top, then pink-lit farm
   halls, then industry, then the glowing engines at the bottom). The whole class story in one view.
2. Daily commute: workers ride lifts up from the rim/underground every morning through checkpoints and back
   down at night. Cheap to simulate, makes the city feel alive, tells the story.
3. Wind from the air system: big vents/fans drive a slow circulation; ridges give ridge lift, vents and the
   Sky Well give thermals. Real glider physics needs this (no wind = no soaring).
4. Drivable land: roads max ~10-12% grade; tall ridges get switchbacks and a few tunnels.
5. Build in rings: core + 2-3 neighbourhoods fully detailed first; the rest procedural/placeholder until
   later. Content is the real limit at GTA-V size, not the GPU.
6. Metro = fast travel between districts; stations = where crowds spawn.
7. Underground drawn separately (only when you're in it), so doubling the space doesn't double the cost.

## Steven's calls on the improvements (2026-12-07)
- GOAL (Steven): a real simulation-scale city: represent everything ~1M people would actually need, at true
  scale. A metro running through fields and fields of crops = good. Talk it through a while before building.
- PAUSED: wind for gliders, daily commute, Sky Well cross-section.
- YES: drivable hills. Land stays steep and dramatic in places; main roads gentle, a few steep streets,
  switchbacks up the steep ridges. Not every slope needs a road.
- YES: build in rings / one district at a time.
- YES: metro as fast travel (placeholder for now). Draft system: driverless metro, one ring line + spokes
  (fits a round city), elevated through the farm fields, underground in the core; quiet trams on the top
  instead of buses; separate automated freight tunnels; big lifts between levels at stations.

## Future-tech pass (2026-12-07)
- RULE (Steven): every system asks 'it's the future, in a dome in the sky, always perfect weather: what would
  they actually have built?'
- SURFACE TRANSPORT (Steven's idea, decided): no normal cars. Little battery 4-wheel recumbent pedal carts
  (velomobiles, e.g. Podbike) with thin bike wheels, pedal or motor, small trailers; small electric shuttles
  for elderly and kids; cargo versions for goods; a few service/emergency vehicles. Roads become narrow
  scenic lanes, which frees land for green and helps the 'too dense' problem. Player drives these.
- RIM (Steven, leaning): packed but well built and cared for, not destitute.
- Claude's future-tech list per system (proposed):
  - Food: sunlit glass farm towers + robot-tended fields; underground robot farm halls; protein from air +
    electricity via microbes (real: Solar Foods 'Solein').
  - Air: algae tubes on facades (green glow; algae make O2 far faster than trees); forest = buffer + Earth memory.
  - Water: ~98% recycled (the ISS does this today); cold dome glass condenses humidity at night -> gutters at
    the rim -> streams down to the lake. Scheduled night mist 'rain' for crops and forest.
  - Waste: pneumatic tubes suck rubbish to the plant (real: Roosevelt Island, Songdo). No garbage trucks.
  - Goods: underground freight pods pop up at local lockers; cargo carts do the last stretch.
  - Power: fusion under the centre + thin solar film on the dome.
  - Health: many small clinics + one big medical centre; drones carry medicine.
  - Dome upkeep: robot crawlers on the ribs.

## Second pass: gaps found (Claude 2026-12-07, proposed)
- PRESSURE (biggest realism point): 18 km is right at the Armstrong limit (~19 km): outside air ~7% of sea
  level, ~-56 C. The dome MUST be pressurised. So: the Gate is an airlock for craft; a breach is the city's
  worst nightmare -> pressure bulkheads, emergency shelters, masks. Dome glass also blocks the strong UV.
- FIRE in a sealed dome is deadly: fire breaks between districts, fireproof materials, fast drones.
- DEATH: no cemeteries (no space). Human composting (real, legal in several US states) feeds the memorial
  forest. Ties the forest to the story.
- POPULATION CAP: a closed world can't grow; birth permits / waiting lists = story tension.
- ECOSYSTEM: crops need pollinators (bees or robot pollinators), birds, soil microbes. Biosphere 2's failures
  came from missing pieces like this. A biodiversity lab / seed and species vault.
- TRADE: what does the city export / need from outside? Other floating cities + salvage runs to the ruined
  Earth. This could be the missing REASON to fly down to Earth (parked carrier problem).
- LEISURE for the rich: lake beach, sports fields, theatres, gliding club, the cart lanes as scenic routes.
- GOVERNMENT: civic centre / council (or the 'king'), courts, records.
- CARTS: wireless charging strips in the lanes.
- YEAR (proposal): ~2200. Far enough for fusion + lift tech; close enough that the city still remembers
  today's cities.

## PIN: Earth below (Steven 2026-12-07, later)
- See Earth from the city: ruined cities, maybe something huge roaming. What apocalypse reads best from 18 km
  up? Its own idea session later.

## Needs list for ~1M people (DRAFT v1, Claude 2026-12-07, Steven to react)
Top = 250k rich on the surface. Rim = 750k in the booster ring. Below = underground (drawn only when you're in it).
Year ~2200: fusion, robots do most heavy work, AI doctors/teachers assist humans, drones for first response.
Counts are realistic-ish rules of thumb, rounded; the game shows them, it doesn't simulate them.

**Homes**
- Top: ~110k homes (2.3 people each): grand estates (1-2), villas (Sky Well cliffs, ridges), townhouses + calm
  mid-rise flats in the 8-12 neighbourhoods, penthouses in the core.
- Rim: ~300k homes in stacked, packed-but-solid blocks (Kowloon-style, not a slum).

**Learning**
- Primary schools ~100: top ~30 small leafy ones, rim ~70 bigger ones. One per neighbourhood centre / rim block.
- Secondary schools ~45: top ~15, rim ~30. Next to metro stops.
- Universities 3 (each gets a landmark card later):
  1. The old prestigious one (top, near the core): founded by the archive-keepers. Old stone + glass campus.
  2. A technical institute (on the rim edge, by industry): engines, lifts, air systems. The rim's ladder up.
  3. Medical school, joined to the main hospital.
- Libraries: 1 grand central library / Earth archive (core) + one small per neighbourhood.

**Health**
- Hospitals 4: 1 big top hospital (core edge, ~800 beds), 2 in the rim, 1 trauma centre by the Gate port.
  (~2.5k beds total; fewer than today because AI + home care handle most things.)
- Clinics ~100: top ~25, rim ~75. Drone ambulance pads on every hospital and many roofs.
- Elder care, mental health centres, a quarantine ward at the Gate (anything from Earth gets checked).

**Food** (~45 km2 of growing area needed)
- ~100 tall glass grow towers (sunlit by day, pink/purple LED at night), clustered in 4-5 farm belts.
- Surface farms ~10 km2: terraces, orchards, vineyards, pastures. Fresh luxury food for the top + the look.
- Below: big LED halls for leafy greens, fish tanks, cultured meat. Most of the rim's food comes from here.
- Markets: a covered market per neighbourhood, rim bazaars, a food hall in the core.

**Water** (closed loop, ~150 L/person/day = ~150,000 m3/day)
- The lake = the city's reservoir (days of buffer). A big cistern under the core.
- 3-4 reclamation plants below. No rain above the weather: water comes back from the air system's condensers.
- Small streams/waterfalls on the surface are the visible part of the loop.

**Power + air**
- 4-6 fusion plants below, near the engines at the base of the rim. Solar skin on the dome.
- A substation per district (small, hidden in hills or under parks).
- Air: forests make most of the oxygen; 4-6 giant fan halls in the rim move and clean the air (the wind source).
  Pressure kept by the sealed dome (city is near the Armstrong limit outside).

**Waste**
- ~100% recycled. Pneumatic tubes under the streets carry trash to sorting plants below. Freight lifts move it.

**Safety**
- Fire stations ~18: top ~8, rim ~10 (rim is denser). Drones arrive first, crews follow.
- Security: Dome Guard HQ in the core, a station per neighbourhood, more in the rim.
- Checkpoints at every lift between rim and top (the class line, a big story point).
- Pressure-loss shelters: everyone within ~5 min of an airtight shelter. Metro stations double as shelters.
- Dome maintenance crews + depots along the rim (they climb the ribs).

**Government**
- Council hall + courts in the core. A small civic office per neighbourhood. Records = the archive.

**Work**
- Offices in the core towers. Light industry + workshops on the rim edge. Heavy industry below.
- Robots do most heavy work; people run, fix and design things.

**Culture + life**
- Museum of Earth / the Memorial (the city's memory theme, maybe the centre structure).
- Theatre/opera house (top), music halls and arcades (rim).
- 1 big stadium (~40-50k seats) in a valley; sports fields + pools in every neighbourhood.
- Places of worship spread around; one grand one.
- The Ark: a zoo/reserve of animals saved from Earth (pastures + forest).
- Memorial gardens instead of cemeteries (no land to spare; trees planted for the dead).

**Moving around**
- Metro ring + spokes, ~35-40 stations. Cart lanes everywhere, small e-shuttles.
- Passenger lifts rim <-> top (with checkpoints) and freight lifts top <-> below.
- The Gate port: airships/shuttles to Earth and other floating cities, customs + quarantine.
- Depots for carts, shuttles, metro trains.

**Open questions for Steven**
- Is the centre structure the Museum of Earth / Memorial?
- The Ark (saved animals): yes or no?
- How many people from the rim make it up: almost none, or a real path (the technical institute)?

## Layers (Steven 2026-12-07: each layer = a floor where stuff happens)
Cross-section v1 (top to bottom): dome | surface (top 250k, core towers in the CENTRE = the action) |
service deck | farm halls | industry | engines. The rim wraps all of it.
- Sky Well shaft: Steven leans toward putting it near the EDGE (not the centre), where top meets rim.
- HOMES live in the RIM (Steven: makes more sense). Only exceptions: shift-crew bunks near the engines.
- SERVICE DECK: 1-2 MEGA MALLS (Steven likes this a lot) at metro hubs / where the rim lifts arrive = the one
  place top and rim shop side by side. Also: metro stations, the giant pillared cistern, food courts, cinemas,
  arcades, clubs (top kids come down for nightlife), gyms, storage vaults, the archive's servers.
- FARM HALLS: plant rows under pink light, fish tanks, meat vats, worker canteens, research labs.
- INDUSTRY: workshops, repair yards, robot depots, recycling sorters, scrap market, freight lifts.
- ENGINES: reactors, fan halls, control rooms, the engineers' guild hall, crew bunks. Dangerous, almost sacred.
- Next: lay out actual rooms one layer at a time (floor plan: what's in it, how you walk it, what you see).
- SERVICE DECK PLAN v1 (Claude sketch 2026-12-07, Steven to react): core hub + archive vaults in the centre,
  giant cistern beside it, metro ring (~half radius) + 4 spokes, 2 mega malls east + west where the rim lifts
  arrive, club street next to the east mall, Sky Well shaft near the SE edge, freight lifts N + S down to farms.
- MEGA MALL v1: rim lifts + checkpoint on one side, metro + lifts to the top on the other; shops run cheap ->
  pricey from rim side to top side (bazaar, chain stores, luxury row); central atrium several floors high where
  both classes meet; food court, cinema, arcade + gym; club street out the back.
- MEGA MALL v2 (Steven's ideas 2026-12-07, replaces v1 layout): ROUND central atrium (several floors) with a
  GLASS LIFT up its middle to the surface. Shops are round/half-round pods off the atrium on walkways; you can
  see into their interiors (luxury, chain stores, bazaar, cinema, arcade + gym, food court). Metro platform on
  one side (the metro runs ON this deck, it doesn't climb), rim walkway on the other: rim people walk in sideways
  from their level of the rim wall (lower rim levels take rim lifts up first). Club street (bars, nightclubs,
  music halls, open late) off the back. The mall is OPEN TO ALL; the CHECKPOINT rings the base of the glass
  lift, so only going up to the top is controlled.

## PIN: Lore + landmark cards (Steven 2026-12-07, update for later)
- Steven wants the plot worked hard as the foundation: places with history, e.g. a prestigious school.
- The needs list only gives COUNTS (e.g. 2-3 universities for ~1M people). The famous ones get a card later.
- Landmark card format: name | where | founded (year, by whom) | why it matters to the city's story |
  look + real-world references | who goes there (top vs rim) | a rumour or secret | must-keep.
- Hook idea for the top university: founded by the people who carried Earth's archives up (ties to the
  seed vault / Earth archive idea and the 'memory of today's cities' theme).
- Later: Qwen can bulk-write names, signs and smaller lore per finished district card (already decided).

## NEXT (handoff 2026-12-08 ~06:00)
Round 28 (freeze fix) is ready in for-gemini/round28-freezes/, not sent yet. ORDER (Steven 12-08): 28 freeze fix ->
city onto the mound (clear filler) -> assets district by district, rim homes, bikes, boosters. NO separate LOD
round: every new asset ships with its own far version (rule in FOUNDATION.md). See brain/projects.md 'START HERE NEXT CHAT'.

## DECIDED 2026-12-08: 5 km mound, grow in place (replaces the 12 km working size)
- Steven: 12 km felt laggy and oversold. Now: R = 2500 m (5 km across, ~2.8x today's area), ~300,000 people
  (~75k top, ~225k rim + below). Room from height and depth (towers, rim homes, the floors underneath).
- SNOW-GLOBE MOUND (Steven): ground ~260 m higher in the middle, falls away to the edge, so from most places you
  see past the lip to Earth below. Rim homes hang UNDER the lip on the hull (placeholder boxes for now). Low lip,
  glass rail later. Built in landscape-lab/ (defaults R 2500, mound 260; ?R=3750&mound=0 = round 26). 120 fps.
- GROW, DON'T REBUILD: crowd-lab/v2 stays the base; Sky Well + Well Tower apartment + core towers stay.
- Gemini split: (1) speed only: freeze fix + far LOD in today's city, no visual change; (2) put the city on the
  approved mound, clear filler districts; (3) the edge: lip + glass rail + Earth view + rim placeholders;
  later boosters (Steven picking designs), then one district per round. Every prompt: --foundation.
- Steven to walk the mound lab and approve the shape before round 2.
- Steven 12-08: 'the new size is perfect'. 5 km mound APPROVED.
- RIM CROSS-SECTION (Steven's sketch: design/refs/rim-sketch-2026-12-08.webp), top to bottom, on the outside of the hull:
  1. The surface lip (top).
  2. A curved GLASS CANOPY (blue in the sketch): a ring-shaped glass dome bulging out from the lip and down,
     enclosing the whole rim-home wall, so the rim homes live under glass with the Earth view through it.
  3. The RIM-HOME WALL: rows of homes stacked on the hull, facing out (placeholder boxes now).
  4. At the base of the wall, still under the glass: a wide ring PROMENADE (orange) with shops at the base of the
     homes and parks along it. The canopy comes down to meet its outer edge.
  5. Below the promenade (red): another row of homes, or windows of the INDUSTRIAL section.
  6. Then the boosters (later, Steven picking designs).
  - Green lines in the sketch = plants: planters and window boxes on the rim homes (Steven 12-08).
- This goes in Gemini round 3 (the edge), split if big: 3a rim shell (canopy, wall rows, promenade, industrial
  windows as placeholders), 3b lip glass rail + real Earth view below.

## (superseded) BUILT: 12 km terrain (2026-12-08)
- landscape-lab/ now defaults to R = 6000 (12 km across); ?R=3750 shows the old 7.5 km version. Same shapes, scaled
  1.6x (hills 1.6x taller too: max ~365 m, divot/well ~-600 m). ~80k placeholder buildings, 2M tris, 85-100 fps.
  Fixed while scaling: building cap, lake bounds, colour heights, well terraces, camera far plane (sky went black).
- FOUNDATION: for-gemini/FOUNDATION.md = the locked rules (story, layers, size, coordinates, sky-terrain.js as the
  one ground truth, never hard-code size-dependent numbers, perf gate). Goes in front of EVERY city v2 prompt:
  `python -I gemini_round.py <round>/PROMPT.md --foundation --files ...` (or paste it first in AI Studio).
- To check: Sky Well sits north-west in the terrain (u -1275, v 2125 x S) but the service-deck sketch says SE.

## NEXT (handoff 2026-12-07 ~22:30)
0. Answer the open questions (centre structure, the Ark, rim kids' path up, malls twins or different), then lay out
   the next layer room by room (farm halls / industry / engines / rim), drawings as PNGs in design/drawings/.

## NEXT (older, handoff 2026-12-07 evening)
1. ~~Needs list~~ DRAFT v1 written (see "Needs list"), Steven to react.
2. Surface land-use map (radius 6 km, working size).
3. Transport network, then one card per district.

## Still to talk
1. ~~Scale~~ (radius 6 km, working size 2026-12-07).
2. Centre structure (options written 2026-12-07; the old 'Spine' details were never saved):
   A. The Spine: a giant column from the core up to the dome's crown, with a rail/lift climbing it. Story: it
      helps hold the dome up. Top = the Crown station (best view in the city; maybe airships dock there).
   B. Spine goes DOWN too: a glass shaft through the underground to the engines. Riding it shows every layer
      (villas, farm halls, industry, engines) = the class story in one ride.
   C. Earth Memorial / Museum of Earth wrapped around the Spine's base.
   Claude's pick: A + B + C together (one landmark, three jobs). Steven to decide.
3. District list (what replaces the filler).
4. Greenery / forest that reads from far.
5. Style of homes in the cutout walls.
6. Sky gardens.

## Districts
(one section each, filled during the talk: purpose, look, real-world references, size, must-keep)

## Bugs to fix by hand (before any Gemini round)
- Hard freeze spikes while flying anywhere (then smooth): check shader compile / chunk build / GC.
- Settings menu lost its graphics-quality option.
- Time-of-day control (bottom left) can't be clicked while the mouse is locked.

## Process
- Fixed viewpoints (core, Sky Well balcony, a valley, the flat section, the divot, far rim): screenshot all after
  every round into design-history/.
- Performance gate: scripted flight path logs worst frame time + freezes (frames over ~50 ms) + triangle / draw-call
  counts. A round that adds freezes doesn't ship.
- One Gemini round = one district or one system, acceptance check written BEFORE sending, excerpt of only the files
  it touches, SEARCH/REPLACE or whole new files, never a whole-city rewrite.
- Reference photos / links go in design/refs/.

## 2026-12-08 (afternoon) - transport decided before the mound
- Surface lanes: bike/cart lanes 2-3 m almost everywhere (long cargo bikes fit). ONE ~6 m service lane per
  district, freight lift -> district middle; looks like a promenade (benches, trees, drop bollards); fire crews use it.
- No big industrial road round the rim (Steven: not needed).
- Heavy freight + construction: underground freight tunnels/lifts (already decided above). A GOODS YARD at each
  freight lift: cargo splits onto bikes; heavy machines come up here. Big builds = pieces made below, lifted, assembled.
- Mound round: lanes are only marked as lines (thin/wide) + freight lift / goods yard spots. No road art yet.
- LATER (Steven: "pretty cool"): visible heavy vehicles now and then, e.g. a slow crawler carrying a big part
  down a service lane at night.
- Steven 12-08: scrap most old districts; REALISTIC SIMULATOR (what it really takes to keep these people alive:
  farms, crops, O2, water); GROUNDED tech, no glowing magic fusion, booster should look like real engines/fire.

## 2026-12-08 (afternoon) - BIG DECISION: stay a floating mound, "one big lie"
- Talked through height and form. Higher = harder (gravity ~99% at 18 km, air ~1/10 as thick); no-booster only in orbit.
  Options weighed: low buoyant dome (Fuller "Cloud Nine"), orbital spinning cylinder (O'Neill, ~8 km x 32 km),
  stay at 18 km. Cylinder rejected for home: no centre (axis = zero-g), whole city always overhead (render cost),
  means starting over, loses the compact centre + malls + monorails-to-centre vibe Steven wants.
- DECISION (Steven): keep the floating MOUND. ONE BIG LIE = whatever holds the city up. EVERYTHING ELSE REAL:
  food, O2, water, power, pressure, freight, construction follow real numbers (realistic simulator). No glowing magic.
- LATER: an orbital O'Neill cylinder as a second place you fly to with the lander (Earth fixed in its end window,
  turning slowly; spins ~every 2 min).
- Still open: height (18 km now = edge-of-space view; lower = real ground + weather), booster look (proposal:
  rings of hydrogen turbines underneath, near-invisible flame, heat shimmer, vapour clouds, roar, crews).
- NEXT: (1) NEEDS SHEET: what keeps ~300k (top) alive, real numbers + sources: food area (~40-50 m2/person
  intensive -> most food in stacked farm halls below), O2 (crops ~ cover it; forest for people/water/cooling),
  water (~98% recycled), power (solar above weather + fission plant + storage), pressure/dome, heat. Short,
  ranked, answer-first. (2) LAND-USE MAP from it. (3) MOUND ROUND (Claude does it): hill shape, zones as plain
  blocks, lanes as lines (bike + 1 service lane/district), freight lifts + goods yards, old filler districts deleted.

## 2026-12-08 (evening) - DECIDED: height, engine, placeholders, mound round plan
- HEIGHT: stays 18 km (Steven). Above the weather (calm, realistic), clouds stay off at city height (speed),
  best view. Weather = something you fly DOWN through in the X22. Cylinder later, higher (~30-50 km), its own area.
- ENGINE: stay on three.js (Steven). Reason: he stays hands-off (Gemini prompt -> Claude installs -> check.py).
  A link anyone opens beats a download. Wall ahead -> WebGPU renderer round, not a restart.
- RULE "ONE AREA AT A TIME": sky city, underground, ground, other cities = separate areas; only the one you are in
  is full detail, the rest are far versions. Lots of identical props = instanced (cheap). Far version for everything.
- AREA LOADER + FAR-DISTANCE ACCURACY (floating origin): NOT in the mound round after all (Claude, changed its
  mind after reading the code). The city sits ~15 km from the world origin at 18 km up = ~1-2 mm precision, fine.
  There is only one area today, so a loader now would be built blind. Build both with the FIRST long trip
  (X22 down to the ground or to another city). The mound round only keeps the city self-contained (one root
  group, everything placed relative to it) so it can become an area later.
- NO weak-PC testing (Steven: doesn't care yet). Still optimise hard; keep the CITY BUDGET.
- PLACEHOLDERS (Steven's rule): if Steven hasn't described something, build a plain placeholder. Never flesh
  anything out unasked.
- GATE: the Gate bridge/ramp + outside pad (buildCityPadG) look like a normal road bridge; Steven dislikes it.
  It becomes an AIRLOCK: plain placeholder block in the hull for now. Deliveries maybe later.
- Booster / X22 launch dock: NOT now (Steven: plenty of room, later).
- KEEP (Steven's district): the Sky Well cutout + Well Tower apartment + the Wedge pad off the terrace + the blue
  core towers. Nothing in it may move or change look.

### Mound round plan (Claude, staged; each stage = check.py + fixed screenshots before the next)
Pre-flight: (1) worth it: yes, approved size, everything after builds on it. (2) better way: don't rewrite the
3.6k-line generator; switch filler OFF with flags (reversible), take the ground from sky-terrain.js (the locked
source). (3) small first: stage 1 only grows the ground, nothing else. (4) silent failure = the kept district
shifting or changing look -> before/after screenshots at the apartment balcony, the Wedge pad and the Sky Well
rim, compared automatically; check.py for speed.
1. GROUND: deck R 1500 -> 2500, ground = SkyTerrain mound, hull/lip/deck scaled from R. The kept district keeps
   its exact world position and height (mound held level under it). Old districts untouched for now.
   DONE 12-08 (d6aedfa). What was built: C.RG = 2500 (deck/dome/lip), C.R stays 1500 = old layout radius. Ground
   inside r 1500 untouched; ring 1500..2500 falls 200 m (C.moundY, flat at the seam, ~17 deg at the lip), plain
   green placeholder. Hull: old cone kept (Sky Well shaft ends on it) + 300 m wall under the lip (window pattern =
   rim-home stand-in) + skirt from the wall foot to the old cone at r 1420. Dome re-sized to the lip.
   Why not SkyTerrain's ground: its Sky Well/lake/ridges sit elsewhere (well at r ~1650 vs ours ~1000), so only its
   mound idea was used. Interior mound slope (centre higher than the old ring) can come in stage 3 once filler is gone.
   Guard: gallery-3d/keep_shots.py TAG --vs before (balcony, Wedge, well rim, core + edge/above/under shots).
2. CLEAR FILLER: old road-graph districts (Gate Quarter, Old Quarter, Canal, Terraces, Engine Works, Harbour,
   Museum Park, Downtown filler) off by flag. Gate bridge -> airlock placeholder.
   DONE 12-08 (057aca4). Steven after flying stage 1: feels big; dome dwarfed the city (2.5 km bubble); bridge/Gate/
   arch/pylons 'suck, scrap them'; roads crossing; wants the mound ORGANIC with VALLEYS RUNNING OUT FROM THE CENTRE
   ('stand in a valley and see the city'), views that line up, a sense of seeing far all the time.
   Built: C.clear (default; ?filler=1 = old city) keeps only Downtown lots/streets + the Sky Well; old landmarks are
   built but not shown (C.addOff). Land = Horg: mound (centre 0 -> lip -200) + 6 valleys at 0/52/175/225/272/318 deg
   (0 = airlock; none toward the Sky Well), 48 m deep, widening outward, ridges + noise; kept zone (C.keepD < 0 =
   Downtown + 150 m round the Sky Well) keeps the old ground, 180 m blend. Hull: old cone from r 1350 (same surface),
   skirt from there; ground clears the hull by >= 14 m. Dome: ellipsoid lid C.domeH 1300 m over the lip (top ~1.1 km
   over the centre, ~400 m over the 700 m spire). Gate -> AIRLOCK block (tunnel + ramp) + pad on the outer ledge.
   Speed: GPU 46% of budget. Shots: keep_shots.py (now also lip, airlock, valley, pad).
   LATER (Steven): every street view designed - things line up, long sight lines. Valleys already aim at the core.
3. ZONES AS PLAIN BLOCKS: land-use zones as flat tinted areas + simple boxes; bike lanes as thin lines,
   1 service lane per district as a wide line, freight lift + goods yard markers. Rough land-use split from the
   needs list (food mostly below in farm halls; surface ~45% nature). Needs sheet with real numbers comes later.
4. FAR VERSION of the whole new city; check.py --accept if slower on purpose and still inside the budget.

## 2026-12-08 (night) - NEEDS SHEET handed to Gemini
- Prompt: for-gemini/needs-sheet/PROMPT.md (Gemini Deep Research, no code). Self-contained: the locked facts are
  copied in, FOUNDATION.md left out on purpose (its code/perf rules don't apply to a research round).
- Asks for: 10 systems (food, O2/CO2, water, power, heat, pressure, waste, homes/space incl. does the rim wall fit
  225k, staff, safety), each with per-person -> city total -> area/floors, location, what's visible, redundancy,
  real anchor. Plus a per-layer budget with a FIT verdict, assumptions, sources. Lift = the one big lie, excluded.
- When it comes back, Claude checks it: anchor numbers (NASA life-support baseline per-person O2/water/food), the
  arithmetic, fake or shaky citations, then turns it into the land-use split for stage 3.

## NEEDS SHEET v1 BACK (Gemini Deep Research, 2026-12-08 night) - Claude-checked
Full text is in Steven's Gemini chat (not saved here). Claude's check: arithmetic redone on every city total and
the budget table (all add up); anchors right (NASA BVAD O2 0.84 / CO2 1.0 kg per person per day, 40-50 m2 growing
area per person, ISS 98% water 2023, Biosphere 2 O2 20.9 -> 14.5% from soil microbes + concrete); all 16 sources are
real papers/reports. Small slips, none change the verdict: "nearly half of power to grow lights" is really ~38%;
~0.3 GW of rooftop solar counted twice in the heat sum; it forgot the core office towers in the surface split.
VERDICT: everything FITS in 5 km + 4 floors below + the rim, at 40 deg latitude.
Key numbers (300k people):
- Power 3.9 GW average (4.7 peak): food 1.9, homes/civic 0.6, industry 0.6, rest small. Solar can't do it (whole
  dome = 1.4 GW avg, 0.6 GW winter). -> 18 x 300 MW fission units on the engine floor (1.5 km2) + 8 GWh batteries;
  solar = ~11% trim (roofs, an outer apron ring, underside panels catching Earth's glare).
- Heat 11.6 GW average to dump (15.4 peak): a ~12 m tall louvered "gill ring" of fans round the lower hull (~13 GW)
  + 7 km2 of dark radiator panels on the underside (~4 GW). Visible from outside.
- Food: 18 km2 of crop area. Surface: 2.3 km2 sunlit farms + 1 km2 glass grow towers (3.5 km2 of racks inside);
  the rest = ONE farm-hall floor of LED racks (11 of 15 km2 used; 2 floors if more meat or lower racks).
  Rich eat poultry/fish/eggs/goat dairy; no beef herds.
- Air: inside pressure 75 kPa (like Aspen) at 24% O2 = Denver-like breathing; cuts dome stress + leaks 28%.
  Leaks ~4,400 t of air/day, topped up by compressing the thin outside air (cheap, ~11 MW).
- Water: ~400 L/person/day circulating (most is farm sweat recaptured), 99.5% recycled. Lake 1.5 km2 x 6 m +
  cistern 0.5 km2 x 10 m on the service deck = ~4 months' buffer. ~150 m3/day lost to the dry outside air ->
  topped up by tanker drones dipping into clouds 5-9 km down (a story reason to fly down).
- Dome: plain glass would burst (~103 MN per metre of tension). Must be a dark CABLE NET / diagrid holding
  10 m panes, anchored in a ~65 m wide ring at the edge. Net air ~11-14 km3 (not 17: mound subtracted).
- Rim: 225k at 30 m2/person (Singapore public-housing level) = 26 floors x 24 m deep = ~105 m tall wall incl. a
  4-level promenade. Or ~150 m tall x 15 m deep so EVERY home faces Earth. Today's placeholder wall is 300 m.
  32 airtight bulkheads every ~500 m (rim breach empties a sector in ~2 min; main dome takes days).
- Surface split (19.6 km2): forest+parks 4.0 (cut into <=0.5 km2 parcels by 30-50 m firebreaks: streams, stone
  walks, wet meadows), lake 1.5, sunlit farms 2.3, grow towers 1.0 | homes for 75k 5.0, lanes/plazas/yards 2.5,
  civic/hospital/university 2.3, dome anchor ring 1.0.
- Below: service deck ~10 of 15 km2 used; industry ~7 of 13; engines 2.3 of 10 (7.7 left for the lift = the lie).
- Imports still needed: ~150 m3/day water, ~5 t/yr reactor fuel (breeder) or ~90 t/yr (normal), ~3-5 t/yr phosphorus.
- Staff: 165k workers; ~47k run the machines; robots do the heavy work.
OPEN for Steven (ranked): (1) rim wall: 105 m terraced (some back flats face lightwells) vs 150 m every-home-faces-
Earth; (2) dome look: dark cable net + edge ring OK?; (3) water tanker drones as lore; (4) latitude (20 deg is
easiest; 40 assumed); 75 kPa air and breeder reactors = Claude says just accept.

## DECIDED 2026-12-08 night (Steven, after the needs sheet)
- WATER TANKER DRONES: YES (Steven loves it). Drones dip into clouds 5-9 km down to top up the ~150 m3/day lost to
  the dry outside air. A story reason for traffic below the city.
- DOME STAYS AS IT IS NOW: clear, NO cable net, no heavy edge ring, nothing that blocks the view. A bit more
  structure is OK only if it doesn't obstruct. = SECOND COMPROMISE next to the lift: the dome's strength is a lie.
- NOT CARRIED OVER from the needs sheet (on purpose): the cable-net / diagrid dome, the ~65 m wide anchor ring
  (that 1 km2 of the surface split goes back to land), and the dome-burst maths. Everything else stands
  (fission + cooling ring + underside radiators, one farm floor, 75 kPa air, firebreaks, rim bulkheads, imports).
- Rim wall height still open (105 m terraced vs 150 m every-home-faces-Earth); Steven asked what it means.

## DECIDED 2026-12-08 late (Steven)
- RIM WALL = 150 m tall x ~15 m deep (incl. the promenade at its base), hanging under the lip. Every rim home touches
  the outer face = has an Earth window; no light-shaft back flats. Main dome lands on the lip on top of the homes; the
  second glass canopy comes out of the wall just under the lip and down to the promenade's outer edge (his sketch).
  Drawing to scale: design/drawings/rim-wall-150m.svg (Steven: "looks perfect"). Today's stand-in wall is 300 m.
- Homes are NOT modelled one by one: far = one band with lit windows (texture), close = real boxes near the camera only.
- BOOSTERS: real design later. For now a ROUGH, deliberately OVERSIZED placeholder shape under the hull ("we know
  it's impossible, so make it huge").

## RIM ROUND 29 prompt final (2026-12-08 late) + LATER list
- Round 29 adds (Steven OK): sky streets every ~10 floors (green stripes), promenade bike lane + slow shuttle,
  fin lifts = express up with a CHECKPOINT at the lip (hidden ordinary lifts inside the wall), airtight ship-style
  fin doors, warm homes / dark machines, glowing line along the canopy, an accent colour per neighbourhood,
  varied balconies. Boosters = round 30 (Waterfall main + 6 gimballed; send after 29 is installed).
- LATER (Steven said later, not now): hanging gardens spilling from where the canopy meets the wall; a thin
  waterfall at each fin plaza from the sky streets to the promenade; glass floor strip at the promenade edge;
  frost in glass corners at dawn; window-cleaning robots on the canopy; heat shimmer (cooling ring, boosters);
  sound (fans, promenade crowd); red/green navigation lights; dark radiator panels underneath; water-drone docks;
  the real fire/smoke effect for the boosters; the lip glass rail + Earth view (round 3b).

## LAND PLAN talk (2026-12-08 late, Steven + Claude)
- Steven after stage 2: the 6 sharp V-valleys read badly from the sky, segment the city, leave a hump + broken road
  next to the kept district (= the blend seam between old and new ground). Wants the city AND his cutout overhauled
  (cutout was an idea holder). Likes several cutouts (more surface area); they can't just go down (floors + boosters).
- Drawings: design/drawings/layout-options-2026-12-08.svg (rings / fingers / crescent), layout-fingers-*.svg
  (straight / curved / 3-lobed dome), layout-organic-*.svg. Steven: likes FINGERS, round dome, dislikes curved
  pinwheel; wants it more organic, but random blobs "don't make sense".
- AGREED DIRECTION: land first, zones follow it (organic for a reason). Proposed (not drawn yet):
  crown = towers + university + hospital + springs plaza on the mound top; RIDGES = city (lanes run along them,
  cutouts dug into them, Sky Well already on one); 3 wide gentle U-valleys picked by the sun (40 deg N): south =
  terraced farms + grow towers at its head, north = shady forest (morning mist), west = sunset lake held by a rock
  dam at the lip, overflow = waterfall inside the rim canopy onto the promenade; water loop = pumped up from the
  cistern to springs at the top, streams down all 3 valleys, drains through the hull; airlock at the end of the east
  ridge with one straight lane up to the core; towers -> mid-rise -> villas at the ridge tips; a few low bike
  bridges across valleys; each valley's stream walk ends at the edge looking back up at the city.
- Cutouts drop ONE floor into the service deck (sunlit mall / metro floor), the Sky Well the biggest; maybe a glass
  floor into the farm hall. Never near the engines.
- REALITY CHECK rule + lie list + real fixes now live in for-gemini/FOUNDATION.md (hollow mound, ballast, breeze,
  pumped water, waterfalls inside glass).
- DECIDED (Steven): EVERYTHING can change now, incl. the apartment, core towers and Sky Well (old KEEP rule lifted).
- LAND PLAN v1 drawn: design/drawings/land-plan-v1-2026-12-08.svg (generator land-plan-v1.py = a real height map;
  zones come from it). Areas: city 11.3 km2, forest+parks 4.3, farms+grow 2.2, lake+streams 1.3. Steven to react.

## ROUND 29 RIM INSTALLED (2026-12-08 late)
- New gallery-3d/src/33r-rim.js (Gemini) + hook in 33g (old 300 m wall + outer ring bands removed). Claude fixed 3 small bugs: canopy shader (basic material has no objectNormal), fins two-sided, fin wall covered the promenade doorway.
- Kept district unchanged (keep_shots r29before/r29after). check.py PASS, GPU 46% of budget (same as before).
- Look notes for later: fins pale grey read as sky in daylight; wall a bit sparkly from far away.
- NEXT: round 30 boosters excerpt (incl. 33r-rim.js) -> Steven sends it.
- DESIGN PASSES on land plan v1 (Claude, 2026-12-08; rule now in FOUNDATION.md):
  AESTHETICS: three-leaf read from the sky is good; ridges are samey tan -> give each ridge a character + landmark
  (east = arrival boulevard, south-west = market/arts, north-west = Sky Well quarter); second skyline = glowing grow
  towers at the farm valley head; plazas every ~400 m along ridge lanes; every ridge lane ends on the crown towers.
  BIKES/CARTS: avg grade 8% but the outer 500 m hits 10-14% (too steep) -> FIX: flatten the ridge tips into a villa
  shelf and put the drop in a short BLUFF at the lip (also the "edge of the world" moment); add 2 flat contour RING
  lanes crossing every valley on bridges = THE CIRCUIT (signature loop ride past forest, lake dam, farm terraces);
  crown -> lake shore = the fun downhill.
  ON FOOT: green within ~5 min of every home (ridges ~1 km wide, valleys both sides); stair-streets + short
  funiculars on steep valley sides; forest trails; terrace paths; each valley's stream walk ends at the edge.
  FLYING: valleys = low canyons to fly through, grow towers = a slalom; a landing pad per ridge + crown; airlock =
  the way out.
  RENDER: ~4-5 km2 forest = ~100k trees -> must be instanced with 3 levels (mesh near, cards mid, canopy surface
  far) + vertex-shader sway for the breeze; buildings merged per chunk; cutout interiors only when within ~500 m;
  mist = cheap height fog in valleys; waterfall = textured card. The mound hides the far side from the ground
  (free saving). Verdict: fits the budget if those rules hold.
- CORRECTION (Steven 2026-12-08): the "carts" are NOT bikes. They are small NARROW ELECTRIC CARS (1-2 seats, no
  pedals, thin efficient wheels). So grades up to ~12% are fine (SF streets go far steeper); the ridge-tip bluff is
  now an AESTHETIC choice only. Fun driving = curves, switchbacks down the valley sides, THE CIRCUIT ring road
  crossing all 3 valleys on bridges, the crown -> lake shore descent. Parking + charging in the hollow mound under
  the ridges (ramps down). Lanes ~3 m per direction. Earlier "bike lane" wording in these notes = car lanes.
- Steven 2026-12-08: takes ALL 10 recommendations; "the power is the pre-planning, attention to detail over graphics".
- LAND PLAN v2 (near-final master plan): design/drawings/land-plan-v2-2026-12-08.svg (generator land-plan-v2.py),
  day + night. Adds: car-free crown + valleys, cars on ridges + THE CIRCUIT ring (r ~1450, bridges over all 3
  valleys incl. a causeway across the lake), tunnels under the crown; 3 wind towers at the crown (stack effect: hot
  air drawn from high, cleaned below, fresh air out of edge vents -> breeze blows up the valleys); water loop (springs
  -> streams -> lake -> dam -> waterfall -> tank under the east ridge = ballast); lake = water + fire reserve + heat
  store; streams + Circuit = firebreaks; parking ramps = shelter entrances; 32 rim lifts (valley lifts -> workers to
  farms/lake/forest, ridge-tip lifts -> villa streets); freight lifts beside the Circuit; ridge characters (east =
  arrival boulevard, SW = markets + arts, NW = Sky Well quarter); landing pads per ridge + crown; places to find
  every few hundred m; bees + birds; programmed seasons; flying: valley canyons, grow-tower slalom, maybe into the Sky Well.
  NEXT: Steven reacts -> build as stage 3 (new ground from this height map, zones as plain blocks, lanes as lines).
- Steven on v2 (2026-12-08): likes it. NIGHT LOOK: roads must NOT glow like a neon flower. Subtle, real street
  lighting: warm lamps, lit windows; good-looking but calm.
- UNDERGROUND (Claude's proposal, Steven to react): everything vertical lives in a few fixed STACKS so we always know
  where things go: 1 crown core (main people lifts + wind-tower air ducts + central station), 3 ridge cores (freight
  lift by the Circuit, people lifts, pipes/power; cutout above), 3 valley shafts (farm valley = produce lifts to the
  farm hall; lake = water plant at the dam; forest = maintenance only), 32 rim lifts at the lip (checkpoint).
  Floors follow the surface plan: METRO RING runs right under THE CIRCUIT, stations under each ridge + a central
  station under the crown; tall halls under the crown/ridges (hill is highest there), low storage under valleys;
  cutouts drop into the ridge stations (Sky Well = NW mall, east = arrival mall, SW = market hall); cistern under the
  east ridge (ballast vs the lake); farm hall below everything, heaviest machines (engines, reactors) centre bottom.

## PASS 3 (2026-12-08 night, Claude): seamless travel, feel, what's left, next
- SEAMLESS TRAVEL (Steven likes "tubes = loading screens"): every trip between AREAS goes through a core ride (glass
  lift, metro, airlock). The ride IS the loading (10-30 s), never a black screen, always something to look at: the
  glass lift passes every floor (mall, pink farm hall, orange industry, dark engines = the class story in one ride);
  the metro has windows onto the service deck. Standard game trick (masked loading / streaming during transitions).
  The 5 km surface is ONE area streamed by distance: no loading while driving or flying. Car speed ~40-60 km/h;
  fast flight only high up (far versions only); valleys are canyons (short sight lines = cheap low flying). Cutouts
  are open holes: load the deck below when you get close; flying into the Sky Well = load the mall on approach.
- WIND TOWERS, plain: reverse chimneys. Hot air collects at the top of the dome; tall hollow towers reach up into it,
  fans pull it down the crown core to the air plant (cooled + cleaned), fresh air comes back out of vents at the
  edge. Real: Persian windcatchers + supertall towers' mechanical floors. PROPOSAL: the 3 tallest crown towers ARE
  the wind towers (louvered intake crowns at their very tops) = fewer objects, a signature skyline, still real.
- FEEL ABOVE: crown busy + vertical; ridges = streets where every cross-street ends in a view down into a valley;
  CRISP city edge along each ridge flank = an EDGE WALK (cafes, best homes) - no sprawl blur, reads clean from the
  sky; valleys quiet (water sound, birds); the lip = vast Earth. A mid-tower at each Circuit/ridge crossing (station)
  as a landmark. Night: calm warm lamps + lit windows, dark valleys, lake reflects the crown. Each ridge its own palette.
- FEEL BELOW: the service deck is not a basement: cutouts give stations daylight; tall grand hall under the crown
  (Grand Central feel), cosy lower ceilings under valleys; glass-floor strips look down into the pink farm hall;
  industry = warm orange work lights + rail cranes; engines = dark, huge, almost sacred.
- LEFT BEFORE BUILDING (none blocking): a simple size table per zone (street widths, block size, height limits) -
  Claude drafts it with the blocks; where the Well Tower apartment goes (proposal: the Sky Well quarter, on the
  cutout's rim, same idea); landing pad detail; the lip rail/bluff (rim rounds).
- NEXT (order): (1) Steven sends ROUND 29 RIM to Gemini now (ready: for-gemini/round29-rim/, AI Studio, thinking
  High); still fits the plan (32 lifts at the lip). (2) ROUND 31 TERRAIN (Gemini builds, Claude installs + check.py
  + keep_shots): port design/drawings/land-plan-v2.py's height() + zone rules to JS as the new ground (hollow-hill
  roof shape, 3 valleys, lake + dam, streams), zones as flat colours, the Circuit + ridge lanes as lines, cores /
  cutouts / freight lifts / pads as plain markers; old Downtown + Sky Well + apartment removed or parked behind a
  flag. Widen valleys slightly (forest + farms each ~1 km2 short). Claude builds the prompt + excerpt next chat.
  (3) Round 30 boosters after 29 is installed.
- SMALL BITS from the talk (so nothing is lost):
  - WHEELS: most efficient real answer = tall, thin, hard low-rolling-resistance tyres + hub motors (like
    super-efficient solar race cars / Aptera). Narrow cars, 1-2 seats.
  - INFINITY LAKE: from the west shore the water looks like it pours off into Earth; walk across the dam top;
    waterfall viewing platform; the waterfall is visible from the rim promenade.
  - PLACES TO FIND (ranked): infinity lake; springs plaza at the crown (where the water starts, between towers +
    university); cutouts dropping into sunlit malls (Sky Well biggest); farm terraces like rice terraces + glowing
    grow towers at the valley head; forest valley with morning mist + trail to a lookout at the lip; a stream walk in
    each valley that ends at the edge, turn round = the whole city climbing the hill above you.
  - WHY OTHER LAYOUTS LOST: rings (forest belt splits the city), crescent (half the edge has no homes), curved
    pinwheel fingers (Steven disliked), 3-lobed dome (kept ROUND: snow-globe identity, real pressure shape, rim
    round 29 assumes a ring), random organic blobs ("don't make sense") -> organic only for a reason (land first).
  - ROUND 2/3 FIXES that shaped v1: a mound sheds water -> rock dam holds the lake at the lip; valleys must not
    split the city -> wide gentle U-valleys, all ridges meet at the crown, bridges across; city edge follows the
    land (where gentle turns steep) so edges are organic for a reason.
  - Steven: "the power of what we're doing is the pre-planning"; attention to detail over graphics. Think systems
    all the way through before building.

## ROUND 31 TERRAIN prompt ready (2026-12-08 late, Claude decided the 4 open stage-3 questions; Steven asked it to)
- Shape = land plan v2 as drawn (crown + 3 ridges + 3 valleys). Lake = west valley at the lip (infinity lake, sunset);
  the Sky Well quarter (apartment) sits on the NW ridge between lake and forest. Home heights kept LOW so streets see
  over roofs to the lip and the crown stays the one skyline: dense 6-10 floors, homes 4-6, villas 2-3, civic 3-6,
  a ~16-floor mid-tower at each Circuit/ridge crossing. Districts = crown + 3 ridge quarters (each its own core,
  freight lift, service lane; matches the underground stacks). Valleys 10% wider.
- Downtown, core towers, Sky Well, apartment, Wedge pad KEPT as is this round (crown placeholder); the seam is fixed
  by a 450 m offset blend. Car-free crown re-zoning = a later round. Boosters (round 30) skipped for now (Steven).
- Port check: 12 sample points in game frame (plan compass th = 88 - game angle); land.selfTest() must pass.
- Files: for-gemini/round31-terrain/ (FULL-PASTE.txt + land-plan-v2.png). Steven pastes the reply here; Claude installs,
  check.py, keep_shots.py before/after.
- Whole-system review (Claude, same night): found + fixed in the prompt: valleys notched the lip (now ease up to a lookout bank with air vents); one flat lake impossible -> 3 STEPPED RESERVOIRS with dams + cascades (~1 km2); new valleys went through the hull at r ~1450 -> hull knee moves in to r 1150 + short wall round the Sky Well; streams only flow down and end in pools; footpaths, firebreak trails, lip path to the 32 fins, arrival boulevard, freight spurs, plazas, open cross streets, transit markers.

## ROUND 31 LAND INSTALLED (2026-12-08 late)
- New gallery-3d/src/33l-land.js (port of land-plan-v2, selfTest passes 14/14) + 33z-zones.js (blocks, lakes x3 + dams, streams, lanes, paths, trees, markers) + hooks in 33g (hull knee r 1150 + Sky Well collar).
- Claude fixed Gemini's seam: nearest-edge projection jumped between Downtown (+55 m) and the Sky Well margin and left 20 m walls; now a smooth gap field + 60 m fade at the kept edge. Left: a ~30% grassy bank below the old hill into the lake-valley head (no road there).
- Numbers: hull clearance 116 m; some interior road bits 13.8% (target 12); 2614 buildings, 7137 trees; check.py PASS, GPU 48% (was 46%), zone route worst frame 50 ms (at the limit).
- Look notes: houses sit in very regular rings, samey from above.

## LAKES + HOOPS cleanup (2026-12-08 late, Steven asked)
- Steven: dark circles cutting through the city from above = the dome's 2 iron hoops (35% / 70% height). Now OFF by
  default (33d-dome.js); ?hoops=1 brings them back. Ribs, base ring, crown ring stay.
- The 3 stepped lakes were "wherever ground < water level": bumps made jagged slivers + blocky water edges. Now each
  lake = a smooth rounded outline (33l-land.js lakeShape / lakeHalfWidth / lakeUV / lakeAt): bed dug 18% to 7 m deep,
  45 m bank + 25 m berm outside (no leaks), water mesh follows the outline. Lake ground tint only under water (33g).
  Levels and dams unchanged. selfTest passes; check.py PASS GPU 47%.
- Noticed, not changed: farm zone has dark contour stripes every 5 m (rice-terrace look) that read as jagged dashes.

## ROUND 32 INSTALLED (2026-12-08 late): one dome + terraced shoulder
- lipY -320 (C.MH 320), domeH 1420; 3 terraces (t .69/.82/.93, 40 m each); lakes on terraces (-127.7 / -200.1 / -255); ridge lanes stop at the first step; terrace streets + tunnel portals; 3 funiculars + stairs (east = arrival from the airlock); step buildings; one continuous dome (R RG+45, equator lipY-50) + lip rail + emergency seal; pad at RG+80 with a glass tube.
- Checked: selfTest pass; edge 13.2 / 13.2 / 16.4 deg below eye from the Circuit (E / SW / NW); lanes 11.8% (13.8% last stretch); hull clearance 118 m.
- check.py FAIL by one frame: zone route (drop to the ground gallery and back) 1 frame just over 50 ms at 3.1 s; it was exactly 50 ms before this round. GPU 47%. Not fixed yet.
- Left for later (Gemini could not see the code): promenade gap under the infinity lake for the waterfall; trees slid off the steps.

## SKY WELL FITTED INTO THE PLAN (Claude, 2026-12-08 late)
- The empty 150 m lawn round the well is gone: kept-zone buffer 150 -> 25 m (JS keepD + GLSL keepDXZ); a 60 m paved plaza ring round the rim; buildings and trees keep off it; NW ridge re-aimed at the well (compass 327).
- The near-invisible seal under the well (5% glass) is now a framed GLASS FLOOR (steel grid every 24 m, cut-out texture: blended came out black) + a dark ring frame. View: clouds/Earth below; the main booster later (round 30 is told to keep it in view).
- Still to do: shaft walls as windows into each floor below + a glass lift; reshape the apartment for the new rim (Steven OK'd).

## ROUND 30 BOOSTERS INSTALLED (2026-12-08 late)
- New 33s-boosters.js (Gemini): main Waterfall booster (3 stepped plates 1.1/1.25/1.4 km, fire off each step, 5 black arms clocked to leave the Sky Well view open), 6 gimballed auxiliaries in the machinery-band gaps, placeholder mist plumes, far version 4 draw calls. Hooks in 33g (build after buildRim, core vent moved under the bottom plate, update).
- Seen from the Sky Well glass floor at night: the orange fire shows through. check.py PASS: GPU 49%, CPU 63% (was 48%), zone worst 50 ms.
- (12-08 late) Sky Well shaft: homes now only in the top ~40 m; below, the wall is windows into each floor: mall (warm white) to -78, farm hall (pink) to -133, industry (orange) to -203, engines (dark, blue slits) below; 5 m slabs between. Glass lift: tube + car on the wall facing the apartment, rim to glass floor, ~2 min round trip (not yet seen in a screenshot).
- (12-08 late) SKY WELL MOVED + RESHAPED (Steven: it cut into the district): centre [-515, 855] -> [-587.1, 977.2] (~140 m out along the NW ridge, 121 deg), shape = oval along the ridge ~440 x 360 m (was ~600 m organic blob touching Downtown). Ground in its kept ring held level at 0 (HoldK). Lift vents skip the hole. Apartment unchanged (moves with the rim; adjust later).
- (12-08 late) STEPS REMOVED (Steven: from the homes you saw only the world, not the city; round 31's organic look was better). Outer shoulder = one smooth S-curve, -120 m * smoothstep(0.5, 1.0, t), lip still -320 (dome/rim/boosters unchanged). Edge 12.5-12.8 deg below eye from the Circuit (~8.5 deg of Earth). Lakes: ~25 m dams, levels -132.4 / -192.7 / -277.0 (t .56-.608, .68-.726, .82-.94); the upper two are short because the valley falls fast. New selfTest values. Contour terrace streets + funiculars kept; no step buildings.
- (12-08 night) ROUND 33 INSTALLED: organic streets (33y-streets.js, Gemini): 655 branch streets, 142 alleys, 386 stair lanes, 25 view streets, 20 squares, car streets <= 11.65%; 3,456 buildings on lots facing their streets (rings + step bands removed); earth dams + reed shores. Street lamps (2,286) and street trees (821) computed but not drawn yet (hook later).
- (12-09) ROUND 34 WATERFALL INSTALLED (33v-waterfall.js): infinity lake -> stone channel -> lip footbridge -> 150 m falls inside the glass -> promenade pool with foam + mist. Claude fixed: the falls shader used 'transformed' before it exists (failed to compile, sheet invisible); falls now unlit + a bit stronger. Cost ~1 ms GPU when it fills the view up close.
