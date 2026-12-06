Round 8: real downtown skyscrapers for the Sky City (three.js gallery, your road-network city, 33g-skycity-gemini.js)

Context: same project as your rounds 3-7. Your road-network city (33g-skycity-gemini.js) is THE city now. Attached:
33g-skycity-gemini.js (current, with my edits) and 33k-kithouses.js (my module that streams real houses into the
Old Quarter; use it as the pattern for this round).

Today every Downtown building is a unit box: rect lots (C.lots, dd.id === "down") go into boxes[] (one InstancedMesh,
windows painted by patchBldFragment, style 0 = office, 4 = glass tower; lots over 110 m get a podium + 1-3 setback
tiers + a crown box; sky bridges between lots over 145 m), and polygon lots (C.polyLots) are extruded with the same
shader. From far away that reads well. Up close it is flat boxes. I want real skyscrapers near you.

Heights are DONE, do not change them: I already raised Downtown (base 8-18 storeys at 3.6 m, centre towers +25%;
tallest lot now ~425 m). Keep every lot's h, b, t, footprint and the r() sequence exactly as they are.

Style: lightly futuristic, grounded. Believable buildings from maybe 10-20 years from now, a step ahead of today,
not sci-fi. Think: glass curtain walls with slim vertical mullions and spandrel bands, chamfered or softly rounded
corners, setbacks with planted terraces and small trees, a few angled or twisted tops, lit crowns and fins at night,
double-height lobbies with warm light at street level, rooftop gardens and plant rooms. Materials: glass (blue-grey
to warm bronze tints), pale concrete, dark steel, some warm timber accents. NO neon signs, holograms, floating parts
or spiky sci-fi shapes. It must sit well next to the existing districts and the lobby building (timber fins, lit
slot windows, steel).

What to build: a new file 33t-towers.js with function skyTowers(env), mirroring kitHouses(env):
1. env: { lots (Downtown rect + polygon lots), e1, e2, H, toXZ, D, P, add, farLayer, kU, setLotBoxes }.
   Polygon lots: lay the tower inside the lot's own box (like kitHouses does) and keep it fully inside the polygon.
2. towerPlan(lot, seed): a deterministic plan from the lot's footprint and h: podium (2-5 storeys, street-level
   glazing, canopy over the entrance), shaft (one of ~5 types: plain glass box with mullions, banded concrete +
   glass, setback "wedding cake" with terraces, chamfered-corner slab, slight twist or tapered top), crown
   (plant room, lit fins, garden roof, or a slim mast on the tallest few). Pick the type by hash + height.
3. Near detail, streamed: within ~250 m of you (drop at ~300 m) build real geometry for each lot and hide its
   boxes with setLotBoxes(lot, false), exactly like kitHouses does. Merge or instance so draw calls stay small
   (aim < 60 draw calls for all near towers). Windows can stay shader-painted on the facade, but mullions, floor
   slab edges, terraces, fins and corners should be geometry so they catch light.
4. Far away nothing changes: the existing boxes stay. But make their colours/tints match the near towers closely,
   so the swap at ~250 m is not a visible pop (fade or dither the swap if you can do it cheaply).
5. Night: ~30% of windows lit, warm and cool mixed (use the same uNight / cityU uniforms the box shader uses),
   lit crowns, red aircraft beacons on the tallest 3-4 towers.
6. Wire it in next to the kit (search for "const kit = /[?&]kit=0/" and "kit?.update("): towers?.update(...) with
   the same arguments; ?towers=0 turns it off (boxes only). Add a `settled` / `progress` getter like the kit has.
7. Leave the pavement round each tower's base clear, and add an empty placeProp(slot) hook (no-op for now) that is
   called for 2-4 spots per lot (benches, planters later).
8. Performance: the owner's GPU is fast, but the city must still hold ~100+ fps at street level on "high".
   Today: ~118 fps at street level. Budget: under +2 M triangles for all near towers.

How to reply (important, the files are big):
- The new file 33t-towers.js: send it whole, in one ```js block, headed FILE: 33t-towers.js (NEW).
- Changes to 33g-skycity-gemini.js: only SEARCH/REPLACE blocks, one per change:

  FILE: 33g-skycity-gemini.js
  <<<<<<< SEARCH
  (exact lines copied from the attached file, enough to be unique)
  =======
  (the new lines)
  >>>>>>> REPLACE

- The SEARCH text must match the attached file exactly (same indentation), so a script can apply it.
- GLSL: every #include / #define must start on its own line.
- Keep comments short. End with a short summary, then the line END OF ROUND 8.
