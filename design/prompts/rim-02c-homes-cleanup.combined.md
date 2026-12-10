You are working on gallery-3d/src/33r-rim.js (Three.js 0.187, WebGL2), the RIM of "Sky City": a ring-shaped
wall of homes ("Rim Homes") under a glass dome, with a walkway ("Edgewalk") at its base.

Last round put interior-mapped rooms behind every window (section 1, "RIM-HOME WALL SHADER + GEOMETRY": home
atlas, screens, unit types, blinds, window clutter). Those rooms are good: KEEP them. This round is a CLEANUP so
the whole facade makes sense up close and reads calm from a distance. It is not the balcony-props round; that
comes next and will build on this.

WHAT IS WRONG (see the attached pictures: head-on at 25 m, 120 m and 320 m)
Three things are placed by three unrelated random hashes, so nothing lines up:
1. The near balcony geometry (from "// Compact reusable geometries for near wall detail" down to the PER-FRAME UPDATE
   banner) puts slabs, BLACK U-SHAPED FRAMES / DARK POSTS and green planter boxes at random bays. The black
   frames sit in front of windows and look like they reach out to a balcony, but they cut straight across
   the rooms behind. Slabs have random widths and offsets that ignore the unit behind them; planters float.
2. The wall shader picks unit types and windows with its own GLSL hash, unrelated to the balconies.
3. Vertical green "vine" streaks are painted at random and read as smears.
Result: head-on it looks like randomly generated noise; from 120 m+ it is grey/black/green static.
Also: "FOR RENT" signs look far too common in the close-up.

THE GOAL (two parts: clean it up, and give it depth with sky courts, rule K)
A facade an architect would draw, with life layered on top. Everything must make physical sense up close:
every balcony belongs to the unit behind it, every planter sits on something, nothing crosses a window that
shouldn't. From far away: calm, clear rhythm, variety of light, no speckle.

RULES
A. ONE SHARED LAYOUT. Build one per-unit layout table in JS, per bay (5.5 m) x per floor: unit type (standard,
   double-height, wide, greenhouse, empty/for-rent, renovation, workshop, same shares as last round), balcony
   type (none, standard, deep, recessed loggia), and anything else both sides need (room cell, light colour,
   blind style can stay in the shader if they don't affect geometry). Store it in a small DataTexture
   (bays x floors, nearest filtering) that the wall shader reads, and build the near balcony geometry from the
   SAME table. No separate JS and GLSL hashes for anything that has to line up.
B. UNITS. A unit's window, frame, balcony and planters all match that unit's width exactly. Wide units span
   2 bays; double-height units span 2 floors (balcony only on the lower floor, or one tall loggia).
C. BALCONIES. Aligned to unit edges: full unit width, or clearly centred. Arranged in a deliberate pattern
   (vertical stacks with some skipped, or a gentle checkerboard per column), never scattered. Each balcony =
   slab + railing (glass or slim metal) + its planter sitting ON the slab at the rail. About 55-65% of units
   get one. Leave each balcony empty of other props: next round fills them.
D. NO DARK FRAME MAY CROSS A WINDOW. Remove the black U frames and loose dark posts. If you want vertical fins
   or party walls between units, put them exactly on unit boundaries, slim, wall-coloured (not black).
E. GREENERY. Window boxes sit under windows (in the shader is fine), planters on balconies. Replace the random
   vertical vine smears with a few deliberate green columns: climbing plants on a trellis along a party wall,
   one every ~6-10 bays, running a stretch of floors. Up close they should look like plants on a trellis.
F. "FOR RENT" on about 2% of units, never two neighbours.
G. FAR VIEW (120 m and beyond). Calm: clear horizontal floor bands, readable bay rhythm, window variety by
   colour and lit/unlit. Fade small high-contrast detail (frames, rails, signs) to an even average with
   distance so there is no black/white speckle or shimmer.
H. NEVER TOO BRIGHT. The owner's standing rule: glows, lit windows and highlights stay calm.
H2. NIGHT LIGHTS ARE TOO MUCH OF A PARTY (the owner, after seeing last round at night). Calm the colours:
   - Most lit homes: warm white (2700-3000 K), with a few neutral and cool whites. That's the base.
   - Screen rooms: keep them, but the TV light is a soft, low tint on the room, not a saturated wash. Drop the
     hot pink/magenta and neon green/cyan screen colours to gentle, desaturated ones; fewer obvious screen rooms
     lit at once (about 1 in 8 lit windows).
   - RGB/LED strips (gaming den, PC desk, VR room): subtle and rare, never the whole window's colour.
   - Greenhouse grow-light green: soft and dim.
   - Goal: from the Edgewalk at night the wall reads like a calm, cozy city of warm windows with an occasional
     cool or coloured one, not a nightclub.I. Don't touch: the bottom 3 shop floors, the sky streets (floors 11, 21, 31), the dome, the Veil glass, the
   Edgewalk, the lift cores. Keep the "(Claude 12-09) kill the night white wall" lines in the wall emissive.
J. Keep ?homes=0 giving the old wall exactly. Add ?tidy=0 to show last round's version for comparison if
   that is cheap; skip it if it would double the code.

K. SKY COURTS (new: the owner wants DEPTH, the wall is too flat). Carve real pockets into the wall:
   - They must feel BIG and AIRY, never cramped (the owner: "I want it to feel airy, nothing claustrophobic").
     Each court is 10-20 floors tall (about 35-65 m), 4-8 bays wide (about 22-44 m) and 15-25 m deep. A wide,
     gently curved back wall is welcome if it's easy; straight is fine for now. Place them through the shared
     layout table, roughly one every 300-500 m around the ring, sizes varied, never touching the shop floors,
     and clear of the lift cores.
   - Where a court spans a sky street (floor 11, 21 or 31), the sky street carries on across the opening as an
     open walkway with a railing, like a bridge through the court. That's the crossing (no other bridge needed).
   - Real geometry, not paint: cut the opening out of the mid/near wall mesh and build the pocket: back wall,
     two side walls, a floor and a ceiling.
   - The back and side walls are homes too: the same interior-mapped rooms and window boxes, facing into the
     court (make the room mapping work on the side walls' orientation). Rooms turn the corners cleanly; nothing
     clips. A few small balconies on the back wall are welcome if they follow the same layout rules.
   - The court floor is a garden: trees, grass and paving, benches (simple instanced shapes, in section 1).
   - Night: a calm warm glow from the lit windows inside and a couple of garden lamps. Never too bright.
   - Far LOD: the far wall shows each court as a darker recess with a soft warm glow at night (shader only).
   - Budget: courts share the wall's material and meshes where possible; at most a few extra draw calls total.

THE PASTE
- The paste below leaves out the parts this round doesn't touch (dome glass, Edgewalk, fins/lift cores,
  industry band) to keep it short; a marked comment shows where. Don't recreate them.

PERFORMANCE
- Same or fewer draw calls than now; everything instanced or in the shader. The layout texture is tiny.
- Report draw calls, triangles and GPU ms on Ultra and High, before and after.

OUTPUT (important)
- Return TWO blocks, each complete:
  1. Section 1: from the "// 1. RIM-HOME WALL SHADER + GEOMETRY" banner block down to just before the
     "// 2. SECOND GLASS CANOPY" banner.
  2. The balcony section: from the line "// Compact reusable geometries for near wall detail" down to just before
     the "PER-FRAME UPDATE" banner.
  I splice both back in. Put the shared layout table in section 1 (it runs first) so the balcony section
  can use it.
- If anything else must change (for example the per-frame update), give it as a short separate find/replace.
- Keep the existing comments and line layout; do not pack code onto fewer lines; keep every GLSL #include /
  #define on its own line.

CHECKS
- Head-on at 25, 120 and 320 m, day and night: up close nothing crosses a window and every balcony matches
  its unit; far away it reads calm.
- A shot looking into one sky court from the Edgewalk, day and night, and one from 300 m showing several.
- Confirm the same layout table drives both the shader and the balconies.

REFERENCE PICTURES (attached)
- head-25-day, head-25-night: close-up, showing the black frames across rooms and the random slabs.
- head-120-day, head-320-day: the noise from a distance.
