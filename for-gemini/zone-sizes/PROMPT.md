# Size sheet: how big every street, block and building in Sky City should be

Paste this whole file into Gemini with Deep Research ON (it needs real sources). No code in this round.

---

## Who this is for
A hobby 3D city in the browser that aims to be a REALISTIC SIMULATOR. The ground and the zones are already
planned (where the city, forest, farms and lake go). The next step fills the city zones with plain blocks, then
real buildings. Before that I need a SIZE SHEET: real-world street widths, block sizes, plot sizes, building
footprints and heights for every zone, so the blocks come out believable. What matters most is NUMBERS IN METRES
someone can build from, with real reference places behind them. Not prose.

## The city (locked facts: work inside these, don't redesign them)
- Year ~2200, a sealed domed city floating at 18 km. Inside: 75 kPa air (like Aspen), mild climate, no rain,
  gentle fan breeze, sunlight like 40 deg N. The lift that holds it up is the one big lie; everything else real.
- SURFACE: a round deck 5 km across (radius 2,500 m, ~19.6 km2), shaped like a hill: ~260 m higher in the middle.
  Land plan: a CROWN on the hilltop (towers, university, hospital, springs plaza), the city on 3 RIDGES running
  down from the crown to the edge, and 3 wide gentle U-VALLEYS between them (south = terraced farms + glass grow
  towers, north = forest, west = 3 stepped lakes with dams). Slopes: gentle on the ridges and crown, steeper
  near the edge (average ~10%). Give rules per slope band: 0-5%, 5-10%, 10-15%, over 15%.
- CUTOUTS: a few big open holes in the ridges drop one floor into a sunlit mall/metro floor below (the biggest,
  the "Sky Well", is a few hundred metres across). Say how blocks and streets should meet a cutout's edge.
- PEOPLE ON THE SURFACE: ~75,000 (wealthy). The other 225,000 live in a rim wall and underground - NOT part of
  this sheet, except as daytime visitors/workers coming up (say how that changes street and plaza sizes).
- SURFACE SPLIT (from an earlier research round): homes 5.0 km2, lanes/plazas/yards 2.5, civic + hospital +
  university 2.3, forest + parks 4-5, lakes 1.5, sunlit farms 2.3, grow towers 1.0. Check that your densities
  fit 75,000 people into ~5 km2 of home land; if not, say what gives.
- HEIGHTS (decided, keep them): dense streets 6-10 floors, homes 4-6, villas 2-3, civic 3-6, one ~16-floor
  mid-tower at each crossing of the ring road and a ridge, and the crown = the one tall skyline (towers). Low
  on purpose: streets should see over roofs to the city edge and the Earth beyond.
- DISTRICTS: the crown + 3 ridge quarters. Each has its own transit core (lifts/metro down), one freight lift,
  one service lane for trucks-size delivery carts.
- TRANSPORT (decided): NO normal cars. Narrow 1-2 seat electric cars (~1.2 m wide, ~40-60 km/h top), bikes,
  walking, small e-shuttles. A contour ring road ("the Circuit") goes round the hill; ridge lanes climb to the
  crown; freight runs in tunnels underneath and comes up at goods yards. Firebreaks of 30-50 m (streams, stone
  walks, wet meadows) split the forest into parcels under 0.5 km2. Each ridge has a crisp city edge with an
  "edge walk" (cafes, best homes) along it.
- GAME LIMIT: each district can only afford a little extra drawing work, so buildings are a KIT of repeated
  types with variations. Fewer, well-chosen types beat many one-offs.

## What I need, in this order
1. STREET HIERARCHY: for each street type (the Circuit, ridge lanes, ordinary streets, lanes/alleys, service
   lane, footpaths, bike paths, stairs/ramps on slopes) give: total width, how it's split (lanes, bike, walk,
   trees), max gradient for bikes and small electric cars, design speed, and real examples. Include car-free
   references (Pontevedra, Vauban in Freiburg, Venice, Dutch woonerf, old hill towns) and what a city with no
   big cars can shrink.
2. BLOCKS AND PLOTS per zone (dense, homes, villas, civic, crown): block size, plot size, building footprint,
   site coverage %, floor area ratio, floor-to-floor height, courtyard or not, people (and homes) per hectare,
   share of green. Name a real neighbourhood for each (e.g. Eixample, Haussmann Paris, Copenhagen, Tokyo
   low-rise, a European villa suburb) and why it fits.
3. BUILDING ON SLOPES: how real hill towns and terraced cities handle it (stepped blocks, streets along
   contours vs straight up, switchbacks, stairs, retaining walls). Rules of thumb with numbers.
4. THE CROWN: how many towers and how tall for a city of this size (count, footprint, height, spacing), plus
   right-sized university, hospital (for 300,000 people total), springs plaza, transit core. Footprints in m2.
5. EVERYDAY SERVICES on the surface for 75,000: schools (by age band), clinics, shops, markets, cafes, sports,
   playgrounds, police/fire posts. For each: how many, footprint, and walking-distance rule (e.g. 5-minute shop,
   10-minute school). Then spacing of plazas and parks.
6. THE KIT: a list of 10-15 reusable building types that could build the whole surface (name, footprint W x D,
   floors, floor height, roof type, ground-floor use, which zones use it, rough count needed). This is the most
   important section.
7. STREET DETAILS: spacing of street trees, lamps, benches, bike racks and cart charging spots; kerb or no
   kerb; paving. Also ROOFS: the city is seen from above all the time (from the crown and when flying), so say
   what real roofs should look like (gardens, solar, terraces, plant rooms) and what share of each.
8. SUM CHECK: one table per zone with area, number of blocks, number of buildings by kit type, homes, people.
   Total must match ~75,000 people and the surface split above (say clearly where it doesn't).

## Format
- Tables first, short notes after. Metres, m2, hectares. Every number gets a source or a "rule of thumb" label.
- Mark anything you assumed. Don't redesign the land plan, heights or transport; flag problems instead.
- After the sum check, repeat the street types, the zone rules and the building KIT as plain CSV tables (one row
  per item, metres), so they can go straight into code.
- End with a short list of "things that will look wrong if we get them wrong" (e.g. streets too wide, blocks
  too big for walking, towers too close).
