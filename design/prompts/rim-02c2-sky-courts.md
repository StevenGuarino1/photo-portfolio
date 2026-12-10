You are working on gallery-3d/src/33r-rim.js (Three.js 0.187, WebGL2), the RIM of "Sky City": a ring-shaped
wall of homes ("Rim Homes", facade at radius RG = 2500 m, about 125 m tall from the Edgewalk at yProm up to
yTop) under a glass dome, with a walkway ("Edgewalk") at its base.

Last round cleaned up the facade: one shared per-unit layout table (a DataTexture read by the wall shader and
used by the near balcony geometry), balconies matching their units, calm night lights. KEEP all of that.
This round adds DEPTH and landmarks: carve giant ROUND COURTS ("rotundas") into the wall.

WHAT THE OWNER WANTS (his words: "they need to be massive", "visible from a large distance", "air, openness
and depth"). These are the rim's landmarks, for the people living here and for the view from afar.

THE ROTUNDA (decided)
- Count and spacing: one at every other lift core (the glass lift cores sit at the 32 old fin angles,
  i * FIN_STEP): use i = 2, 4, ..., 30, so 15 rotundas, about 980 m apart, skipping the airlock at angle 0.
  Centre each one on its lift core's angle, so the lift core stands inside the rotunda's mouth as a feature.
- Shape in plan (seen from above): a CIRCLE carved into the wall, bigger than its opening. The circle's
  diameter is about 110 m (radius 55 m); its centre sits 35 m behind the facade (at radius RG - 35), so the facade
  opening (the chord where the circle meets the wall line) is about 85 m wide and the circle reaches 90 m back,
  well past a half circle. The small part of the circle that falls outside the facade is just open Edgewalk.
  The curved inner wall wraps more than 180 degrees around you, like standing inside a giant drum.
- Height: floor at Edgewalk level (yProm, open to the walkway like a plaza), flat ceiling at about 80% of the
  wall height (about 100 m up, on a floor line). Flat floor, flat ceiling, curved walls. Above the ceiling the
  normal facade continues up to yTop (the top band stays for future high-end homes).
- Inner curved wall = homes: the same interior-mapped rooms, window boxes and calm night lights as the facade,
  facing into the rotunda. Build the curved wall as flat facets (one facet per bay, about 5.5 m) so the room
  mapping works per facet. Balconies on the inner wall are welcome, following the same layout rules.
- The sky streets at floors 11 and 21 cross the opening as open walkways with railings spanning the mouth along
  the facade line, like bridges through the rotunda (floor 31 is above the ceiling, so it runs on normally). The
  sky streets' 4 m recess is part of the wall's revolved profile, so it gets cut with the rest of the gap.
- The base ring of the rotunda (bottom 3 floors of its inner wall) = shop shells, like the Rim Shops on the
  facade (simple placeholders; a later round fills them).
- The floor = an open plaza and garden: paving, a few trees, grass patches, benches (simple instanced shapes,
  in section 1). Keep it open and airy.
- The ceiling: flat and plain for now, with a soft calm glow ring at its edge at night. (A later round may put
  something special up there; keep it a clean, separate surface.)
- Night: calm, warm. The inner wall's lit windows plus a few garden lamps. Never too bright.
- From far away (the far wall cylinder, farGroup, stays whole): the shader paints each rotunda as a big dark
  recess the size and shape of the real opening, with a soft warm inner glow at night, so the 15 landmarks read
  clearly across the ring.

HOW TO BUILD IT (decided)
- Claim cells through the existing layout table: set the reserved A channel (A = rotunda id + 1) on every cell
  in each opening's angle span and floor range, so the facade shader and the balcony pool skip those cells.
- Where things live: rotunda geometry goes in midGroup (it shows whenever the mid wall does); beyond that the far
  cylinder's shader paints the openings.
- Cut the hole: the mid/near wall is a revolved band (addBand over 0..2PI, 384 segments). Build it as arcs
  instead, leaving a gap over each rotunda's opening span for the rotunda's floor range; the rotunda's curved
  wall, floor and ceiling fill the gap. The bottom 3 floors' plaza mesh also gets the gap.
- The existing small 20 m shop plazas at those lift cores go away inside a rotunda (the rotunda replaces them).
- IMPORTANT, the inner wall's rooms: the facade shader finds its unit by ring angle + height in the layout
  table, but the rotunda's inner wall sits inside claimed cells (A != 0), so that lookup can't be used there.
  Give the rotunda wall vertices their own addressing (e.g. a uv or attribute = facet index + floor, and a
  rotunda flag) and let the shader pick room cell, light and blinds from that with the same per-unit logic, so
  the inner wall gets the same calm lived-in rooms. About 45 facets per rotunda.
- WALKING IN: the player must be able to walk from the Edgewalk into the plaza. Expose a small helper on the
  returned rim api, e.g. rotundaFloorAt(x, z) -> plaza floor height or null (world coords, same space as the
  rim's other api), and list in your notes where the walking/floor code should call it; I'll wire it in.- Keep clear of the lift core geometry (outside this paste; it stands at the rotunda's centre angle, about
  0-10 m out from the facade), so leave a clear zone of about 12 m around that angle at the mouth.

DON'T TOUCH: the dome, the Veil glass, the Edgewalk deck, the top band above yTop, the airlock. Keep the
"(Claude 12-09) kill the night white wall" lines in the wall emissive. Keep ?homes=0 working.

PERFORMANCE
- A few extra draw calls at most (rotundas share the wall material; one instanced mesh for plaza trees/benches).
- Report draw calls, triangles and GPU ms on Ultra and High, before and after (estimates are fine).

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
- From 320 m and from 1 km: several rotundas clearly visible as giant openings along the curve.
- Standing on the Edgewalk at a rotunda's mouth, day and night: it feels huge and airy; rooms on the curved
  wall line up; the sky-street bridges cross the opening; nothing clips.
