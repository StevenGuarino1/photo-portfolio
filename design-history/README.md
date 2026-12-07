# Design history

A picture timeline of how the game looks over time, so at the end we can see where it started.
Steven asked for this on 2026-12-07. Claude adds a screenshot whenever something changes in a way you can see
(a new model, a new look, a big layout change). Not every small tweak.

**File names:** `YYYY-MM/YYYY-MM-DD_<thing>_<what changed>.png|jpg`, where `<thing>` is wedge, city, roads,
skycity, night-sky and so on. Add a line below for each new picture, newest at the bottom.

**Older shots:** `gallery-3d/shots/` holds ~170 test screenshots from before this folder (cars, AO, city aerials, sky).
The few that show a real step are copied here.

## Timeline

### 2026-12-05
- `city_layout-before-gemini-roads.png`, `city_aerial-gate.png`, `city_downtown.png`, `city_gate-and-pad.png`: the
  Sky City before Gemini redid the roads.
- `roads_map-0-claude.png`: Claude's road map (top down).
- `roads_map-1-gemini.png`, `roads_map-2-gemini.png`: Gemini road network, rounds 1 and 2 (minor streets broken up).
- `roads_map-3-gemini-connected.png`: street fix, connected streets (578 blocks, ~3,700 buildings).
- `skycity_18km-altitude.jpg`: the city lifted to 18 km, clouds far below.

### 2026-12-06
- `skycity_deck-view.jpg`, `skycity_view-down.jpg`: the view off the deck and down the Sky Well.

### 2026-12-07
- `roads_lots-round21-old-quarter.png`: round 21 building lots on the real Old Quarter roads (overlapping corners;
  fix round 21c not done yet).
- `night-sky_round23-street.png`: night overhaul, real Milky Way and moon from the street.
- `wedge_round16-rocket-bell_flight-lab.jpg`: the Wedge (round 16 model) on the flight-lab pad, keyboard HUD.
  Last look with the big rocket engine bell on the back, before the propulsion rework.
- `roads_lots-round21c-old-quarter.png`, `roads_lots-round21c-downtown.png`: round 21c fix passes (0 overlaps, 0 on road,
  frontAngle 0.3%). Old Quarter = proper perimeter rows + corner lots; Downtown still loose (separate boxes, two giant
  interior slabs).
- `roads_round21c-in-city_lots-map.png`, `city_round21c-overview.png`, `city_round21c-old-street.png`: round 21c ported
  into the city. Street fronts from 21c, block middles filled by the old splitter where clear (7,234 buildings, was 3,435).
