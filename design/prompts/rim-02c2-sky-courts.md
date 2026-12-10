You are working on gallery-3d/src/33r-rim.js (Three.js 0.187, WebGL2), the RIM of "Sky City": a ring-shaped
wall of homes ("Rim Homes") under a glass dome, with a walkway ("Edgewalk") at its base.

Last round cleaned up the facade: one shared per-unit layout table (a DataTexture read by the wall shader and
used by the near balcony geometry), balconies matching their units, calm night lights. KEEP all of that.
This round adds DEPTH: the owner says the wall is too flat. Carve SKY COURTS into it.

SKY COURTS. Carve real pockets into the wall:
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

- Claim the courts' units through the existing layout table: set the reserved A channel (A = court id + 1, or
  just a flag) on every cell a court covers, so the shader and the balcony pool skip those cells.
- How to cut the hole (decided): the mid/near wall is a revolved band (addBand over 0..2PI, 384 segments). Build
  it as arcs instead, leaving a gap over each court's angle span for the court's floor range; the court's
  back/side walls, floor and ceiling fill the gap. The far wall cylinder (farGroup) stays whole: the shader
  paints courts there as darker recesses (calm warm glow at night) from the same table.- Never too bright (standing rule). Don't touch the shop floors, the dome, the Veil, the Edgewalk, lift cores.

PERFORMANCE
- At most a few extra draw calls. Report draw calls, triangles and GPU ms on Ultra and High, before and after.

OUTPUT (important)
- Return the same two blocks as last round, each complete: section 1 (from the "// 1. RIM-HOME WALL SHADER +
  GEOMETRY" banner to just before "// 2. SECOND GLASS CANOPY") and the balcony block (from "// Compact reusable
  geometries for near wall detail" to just before the "PER-FRAME UPDATE" banner). I splice both back in.
- Two parts of section 1 are left out of the paste as marker lines: "// [[KEEP buildHomeAtlases]]" (the room-picture
  atlas; its cell list is in the comment under it) and "// [[KEEP legacy wall shader]]" (the ?homes=0 old wall).
  Keep both marker lines exactly where they are in your output and don't rewrite those parts; I put them back.
- The paste also leaves out sections this round doesn't touch (Veil glass, Edgewalk, fins/lift cores, industry
  band); a marked comment shows where. Don't recreate them.
- Build the simplest version that does this. After the code, 5-10 lines: what changed and anything you couldn't do.
- Anything else as a short find/replace. Keep comments and line layout; every GLSL #include/#define on its own line.

REFERENCE PICTURES (attached): the cleaned-up wall head-on at 120 m and 320 m by day, and at 120 m at night.

CHECKS
- A shot looking into one court from the Edgewalk, day and night; one from 300 m showing several courts.
- Courts feel big and airy, rooms turn the corners cleanly, nothing clips.
