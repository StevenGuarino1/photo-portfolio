# Needs sheet: what it really takes to keep 300,000 people alive in Sky City

Paste this whole file into Gemini with Deep Research ON (it needs real sources). No code in this round.

---

## Who this is for
This is a design project for a hobby 3D city in the browser, and the goal is a REALISTIC SIMULATOR. The city
has to be believable to someone who knows the real numbers. Your report becomes the "needs sheet". The next
step turns it into a land-use map: which zones go on the surface and which floors go underneath, and how big
each one is. So what matters most is AREAS, VOLUMES, POWER and COUNTS that someone can build from, not prose.

## The city (locked facts: work inside these, don't redesign them)
- Year ~2200. Earth below is ruined. The city is a sealed, domed, floating refuge at 18 km altitude, above the
  weather. Outside air is ~7% of sea-level pressure at about -56 C, and sunlight is strong and nearly
  cloud-free. Latitude isn't decided: assume ~40 deg and say how much the answer changes at 20 deg and 55 deg.
- THE ONE BIG LIE: whatever holds the city up (the lift/boosters). Don't calculate, question or budget it.
  EVERYTHING ELSE must follow real numbers: food, oxygen, CO2, water, power, heat, pressure, waste, freight.
- GROUNDED TECH: prefer what exists or is clearly on the way today (fission, solar, batteries, LED farming,
  water recycling like the ISS, bioreactors). Fusion, cultured meat at scale and similar get a "speculative"
  label and must never be the only way a need is met. No magic.
- Mostly closed: assume almost nothing comes from outside (rare trade with other floating cities and salvage
  from Earth). Say what small imports would still be needed, if any.
- POPULATION: 300,000 total. ~75,000 wealthy on the surface, ~225,000 in the rim homes (a wall of homes hung
  on the outside of the hull under the surface's edge, behind a glass canopy, facing out to Earth) and in the
  floors underneath. Ignore any older figure of 1 million.
- SIZE: the surface is a round deck, radius 2,500 m (5 km across), so ~19.6 km2. It's shaped like a gentle
  mound, ~260 m higher in the middle. About 45% of the surface is nature: forest valleys, a lake, parks, sunlit
  farms and glass grow towers (tall farm towers, sunlit by day, pink/purple LED at night; already decided).
- DOME: a sealed glass/structural lid over the whole surface, ~1.3 km high above the edge, so roughly 17 km3
  of air. Check this volume and use your own figure if mine is off.
- LAYERS, top to bottom: dome | surface | service deck (metro, 2 big malls, a giant water cistern, nightlife) |
  farm halls | industry | engines. The rim of homes wraps the outside of these layers. Assume each floor below
  can use up to ~15 km2 (the hull narrows going down). How many floors each system needs is part of your answer.
- RIM: the hull's outside wall is ~15.7 km around. Rim homes stack on it under a glass canopy, with a ring
  promenade (shops, parks) at its base and industrial windows below that.
- TRANSPORT (decided): bikes and small carts on narrow lanes, one service lane per district, a metro on the
  service deck, and underground freight tunnels with freight lifts up to goods yards. No cars.

## What I need: one section per system, in this order
1. FOOD: calories and diet (say what diet you assume, rich vs rim if they differ), growing area per person
   with sources, sunlit vs LED split, the power and heat of the LED part, protein sources, how many farm-hall
   floors that means, and what is visible on the surface.
2. OXYGEN and CO2: per-person use, how much the crops cover, what else is needed (algae, chemical scrubbers,
   backup), the Biosphere 2 lessons (soil microbes, concrete soaking up CO2) and how this city avoids them.
3. WATER: per-person use (drinking, food prep, washing, farms), the recycling rate you'd really trust, the
   buffer (days of reserve, the lake, the cistern) and plant sizes.
4. POWER: total demand built bottom-up from every system here, then the supply mix (solar on the dome or the
   underside, fission, storage for night) with real areas and masses. Say plainly whether solar alone could
   work at 18 km.
5. HEAT: every watt ends up as heat. How does a sealed city at 18 km get rid of it: radiators, heat exchange
   with the thin cold outside air? Give sizes and where they'd sit (they may be visible from outside).
6. PRESSURE and AIR: the right inside pressure and O2 mix (sea level vs reduced pressure with richer O2, and
   the fire risk trade-off), plus leak rate, make-up air (can thin outside air be compressed?), breach
   response and shelters.
7. WASTE and NUTRIENTS: sewage, food waste, trash and the dead (composting), and closing the nutrient loop
   back to the farms.
8. HOMES and SPACE: floor area per person for the 75k surface and the 225k rim. Check whether the rim wall
   fits 225,000 people at a decent standard, and what wall height and depth that needs.
9. PEOPLE TO RUN IT: rough headcount per system (with robots doing most heavy work), so we can see what share
   of the rim works where.
10. FIRE, HEALTH and SAFETY numbers that change the floor plan (shelters, fire breaks, hospital beds).

For every system give:
- the key numbers WITH UNITS: per person, then city total, then area or floors or volume;
- where it sits (surface / service deck / farm halls / industry / engines / rim / outside the hull);
- what a player would SEE of it on the surface or from outside;
- redundancy: how much spare is built in and why;
- the real-world anchor (ISS, NASA's life-support baseline document, Biosphere 2, MELiSSA, BIOS-3, vertical
  farms, submarines, Antarctic bases, etc.).

## Output format (important)
- PART A, PLAIN SUMMARY, at most 300 words, for a non-technical reader, readable aloud. Ranked: the 5 numbers
  that shape the city most, then the 3 biggest surprises or problems with the current design, with the fix
  you'd suggest for each.
- PART B, THE SHEET: one section per system as above. Tables are fine here.
- PART C, THE BUDGET: one table adding everything up. For each layer (surface, service deck, farm halls,
  industry, engines, rim, outside hull): area used vs area available, and total power and heat. Then a
  verdict: does it FIT, and if not, what gives (more floors? less luxury space for the rich? more imports?).
- PART D, ASSUMPTIONS and OPEN QUESTIONS: every assumption you made that a designer should confirm.
- PART E, SOURCES: title, author/organisation, year, link.

## Rules
- Every number carries a unit and either a source or the word "estimate". Never invent a citation. If a
  source is shaky or the evidence is thin, say so.
- Show the arithmetic for city totals (per person x 300,000 = ...) so they can be checked.
- If a locked fact above makes something impossible or absurd, say so at the top of Part A; don't quietly
  work around it.
- Be concrete. "Large farm halls" is useless; "3 floors x 12 km2 of LED racks at 5 tiers" is useful.

## Acceptance check (start your reply by confirming each line)
1. All 10 systems covered, each with units, location, what's visible, redundancy and a real-world anchor.
2. Part C adds up and gives a clear FIT / DOESN'T FIT verdict per layer.
3. No figure without a source or the label "estimate"; speculative tech is labelled.
4. Part A is under 300 words and readable by a non-expert.
