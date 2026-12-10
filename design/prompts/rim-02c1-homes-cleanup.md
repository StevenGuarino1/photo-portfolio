You are working on gallery-3d/src/33r-rim.js (Three.js 0.187, WebGL2), the RIM of "Sky City": a ring-shaped
wall of homes ("Rim Homes", radius RG = 2500 m) under a glass dome, with a walkway ("Edgewalk") at its base.

Last round put interior-mapped rooms behind every window (section 1, "RIM-HOME WALL SHADER + GEOMETRY": home
atlas, screens, unit types, blinds, window clutter). Those rooms are good: KEEP them. This round is a CLEANUP so
the facade makes sense up close and reads calm from a distance. No new features beyond the rules below: build
the simplest version that satisfies them. Balcony props come in a later round.

WHAT IS WRONG (attached pictures: head-on at 25 m, 120 m and 320 m)
Three things are placed by three unrelated random hashes, so nothing lines up:
1. The near balcony geometry (from "// Compact reusable geometries for near wall detail" to the PER-FRAME UPDATE
   banner) puts slabs, BLACK U-SHAPED FRAMES / DARK POSTS and big green planter blocks at random bays. The black
   frames sit in front of windows and look like they reach out to a balcony, but they cut straight across the
   rooms behind. Slabs have random widths and offsets that ignore the unit behind them; planters float.
2. The wall shader picks unit types with its own GLSL hash, unrelated to the balconies.
3. Vertical green "vine" streaks are painted at random and read as smears.
4. "FOR RENT" signs are far too common.
5. At night the window colours are too much of a party (saturated pink, neon green, cyan).
Result: head-on it looks like random noise; from 120 m+ it is grey/black/green static.

THE GOAL
A facade an architect would draw, with life layered on top. Up close everything makes physical sense: every
balcony belongs to the unit behind it, every planter sits on something, nothing crosses a window. Far away:
calm, clear rhythm, variety of light, no speckle. At night: a cozy city of warm windows, not a nightclub.

PRIORITIES if you must trade off: (1) nothing crosses a window, (2) one shared layout, (3) calm night lights,
(4) calm far view, (5) greenery.

RULES
A. ONE SHARED LAYOUT TABLE (decided, do it this way):
   - Build it once in JS at the top of section 1. Grid = NB bays x NF floors, NB = round(2*PI*RG / 5.5),
     NF = the number of home floors the wall has (count from yProm with FLOOR_H).
   - Fill it with a deterministic integer hash (no Math.random, no floats-from-sin). Per cell, RGBA8:
     R = unit type (0 standard, 1 double-height, 2 wide, 3 greenhouse, 4 empty/for-rent, 5 renovation,
     6 workshop; same shares as last round), G = balcony type (0 none, 1 standard, 2 deep),
     B = anchor flags (which cell is the unit's origin for wide/double units), A = 0 (reserved: the next round
     uses it to mark sky-court cells).
   - Upload it as a DataTexture (NearestFilter, no mipmaps). The wall shader reads it with texelFetch at
     ivec2(bay, floor) instead of its own unit-type hash. Room cell, light colour and blind style may stay
     shader-side (they don't affect geometry).
   - The near balcony code (including its rebuild-around-the-camera pool) reads the SAME JS table. Today that
     pool walks 11 m columns (COL_W, 2 bays) with its own colHash; make it walk bays/units from the table.
   - Real balcony geometry only exists near the camera; further out the wall shader paints balcony hints (slab
     lines, shadows). Those painted hints must also come from the table's balcony cells, so the near geometry
     and the far painting agree and nothing jumps when the near pool rebuilds as you move.
B. UNITS. A unit's window, frame, balcony and planter all match that unit's width exactly. Wide = 2 bays,
   double-height = 2 floors (balcony on the lower floor only). Keep the bottom 3 shop floors and the sky streets
   (floors 11, 21, 31) out of the table's home logic, exactly as they are now.
C. BALCONIES. Full unit width, aligned to unit edges. Pattern: each bay column gets runs of balconies stacked
   2-6 floors high with 1-3 floor gaps between runs; neighbouring columns are offset so it reads as a gentle
   stagger, never scattered. About 55-65% of home units get one. Standard = 1.6 m deep, deep = 2.4 m.
   Each balcony = slab + slim railing (glass with a thin top rail) + a low planter (about 0.4 m tall) sitting on
   the slab along the rail. Nothing else on it this round.
D. NO DARK FRAME MAY CROSS A WINDOW. The black U frames are frameGeo / winFrameIM ("Window frame on almost
   every bay" in the near pool): delete them, their material and MAX_FRAME. No fins or party walls this round.
E. GREENERY. Window boxes under some windows (shader) and the balcony planters. Delete the random vertical vine
   streaks. Instead: green columns, one every 6-10 bays, on the line between two units, running 6-15 floors:
   a slim trellis with climbing plants (shader on the wall is fine), clearly plants on a trellis up close.
F. "FOR RENT": about 2% of units, never two neighbours.
G. FAR VIEW (120 m and beyond): clear horizontal floor bands, readable bay rhythm, window variety by colour and
   lit/unlit. Fade small high-contrast detail (rails, signs, frames) to an even average with distance: no
   black/white speckle or shimmer.
H. NIGHT LIGHTS, CALM (owner's standing rule: never too bright):
   - Most lit homes warm white (2700-3000 K), a few neutral and cool whites.
   - Screen rooms stay, but the TV light is a soft, desaturated tint on the room, not a wash. Replace the hot
     pink/magenta and neon green/cyan screen colours with gentle ones. About 1 in 8 lit windows shows a screen.
   - RGB/LED strips (gaming den, PC desk, VR room): subtle and rare, never the whole window's colour.
   - Greenhouse grow light: soft and dim.
I. DON'T TOUCH: the bottom 3 shop floors, the sky streets, the dome, the Veil glass, the Edgewalk, the lift
   cores. Keep the "(Claude 12-09) kill the night white wall" lines in the wall emissive. Keep ?homes=0 giving
   the old wall exactly.

THE PASTE
- The paste below leaves out the parts this round doesn't touch (dome glass, Edgewalk, fins/lift cores,
  industry band) to keep it short; a marked comment shows where. Don't recreate them.

PERFORMANCE
- Same or fewer draw calls than now; everything instanced or in the shader. The layout texture is tiny.
- Report draw calls, triangles and GPU ms on Ultra and High, before and after (estimates are fine).

OUTPUT (important)
- Return TWO blocks, each complete:
  1. Section 1: from the "// 1. RIM-HOME WALL SHADER + GEOMETRY" banner block down to just before the
     "// 2. SECOND GLASS CANOPY" banner (the layout table goes at its top). The room-picture atlas function is
     left out of the paste: keep the "// [[KEEP buildHomeAtlases]]" marker line exactly where it is in your output
     and don't rewrite that function; I put it back. Its cell list is in the comment under the marker. Same for the
     "// [[KEEP legacy wall shader]]" marker (the ?homes=0 old wall): keep the marker line, don't rewrite it.
  2. The balcony block: from the line "// Compact reusable geometries for near wall detail" down to just before
     the "PER-FRAME UPDATE" banner.
  I splice both back in.
- If anything else must change (for example the per-frame update), give it as a short separate find/replace.
- Keep the existing comments and line layout; do not pack code onto fewer lines; keep every GLSL #include /
  #define on its own line. Use texelFetch (WebGL2) for the table.
- After the code, 5-10 lines: what changed and anything you could not do.

REFERENCE PICTURES (attached)
- head-25-day, head-25-night: close-up, showing the black frames across rooms, the random slabs, the night colours.
- head-120-day, head-320-day: the noise from a distance.
