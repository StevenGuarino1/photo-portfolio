You are working on gallery-3d/src/33r-rim.js (Three.js, WebGL2), the RIM of "Sky City": a ring-shaped
wall of homes under a glass dome, with a promenade at its base. Fins 2-32 were removed (only the airlock fin
at angle 0 stays; the glass lift cores at each old fin position stay).

THIS ROUND (A of 2) is ONLY the windows of the homes: rooms behind the glass, unit variety and window life.
Work in the shader of section 1 ("RIM-HOME WALL SHADER + GEOMETRY"). Do NOT touch balconies, the dome,
the promenade, the shops (the bottom 3 floors stay as shop shells) or anything else. Balconies, people and
motion come in round B.
Keep the "(Claude 12-09) kill the night white wall" lines in the wall emissive: they stop the windows
blowing out to white up close.

THE GUIDING IDEA
This game is told through visual storytelling. Every home should look like someone lives there, and a
player who stops and looks should be able to read little stories in the windows and on the balconies.
Variety and density of life matter more than polish. Nothing should look copy-pasted from 20 m away.

1. REAL ROOMS BEHIND THE GLASS
- Replace the "dark recessed glass" windows with interior-mapped rooms. Use the crown kit's technique:
  its interior-mapped glass (uRoomSize, 2-layer furniture silhouettes from an atlas, day/night room light,
  blinds). The relevant part of crown-lab/crown-kit.js is pasted below FOR REFERENCE ONLY. The kit is
  appended to the same script at build time, but its atlas and shader are internal, so build the homes'
  own atlas and shader chunk inside 33r-rim.js, adapted from it. Do NOT edit or return crown-kit.js.
- Start the homes atlas with the kit's 8 cells redrawn for homes (living room, bedroom, etc.), then add
  8 new home-specific cells:
  - kitchen with a hanging pan rack
  - kids' room with bunk bed and toys
  - studio with an easel and canvases
  - music corner with guitars on the wall
  - bookshelf-lined reading nook
  - home gym
  - plant-jungle room
  - moving boxes (someone just arrived or is leaving)
  Then add 4 SCREEN cells. People here live on screens, so these are common: about 35% of lit rooms
  use one.
  - Living room with a HUGE wall TV, a bit beyond today: it covers most of the back wall, ultra-thin, with
    a sofa facing it.
  - Gaming den: the same giant TV, plus a gaming chair, a controller on the table, a rug and LED strip glow.
  - PC battle-station: a desk with a wide curved ultrawide plus a second monitor, RGB glow under the desk,
    and a VR headset on a stand beside it.
  - VR room: an open floor with a ring-shaped omnidirectional VR treadmill platform in the middle, a
    headset hanging on a hook, and soft floor-edge lights.
  The screens must ANIMATE. Draw the screen as its own emissive rectangle inside the room cell (a
  separate mask channel). In the shader, give it a slowly shifting colour (blue, warm film tones, green
  game-field, bright cartoon) with occasional cuts. Light the room from the screen: cast that colour
  onto the room and the window glass, the way a TV room glows at night.
- Readability rule: keep all the detail, and make sure the overall shape reads.
  - Up close, the more detail the better. Do NOT strip detail out.
  - From the promenade (~30 m), each cell's big shape and its key object must still tell you what it is.
    The giant TV, the easel, the treadmill ring and the bunk bed should all be recognisable.
  - Get there with the silhouette, contrast and lighting of the key object, not by removing the small stuff.
- Each window picks a room cell, a wall colour and a light colour (warm, cool or TV-blue) from a hash of
  its bay, so neighbours differ.

2. UNIT VARIETY (break the grid)
Hash-driven, per bay:
- about 70% standard single-floor flats
- about 10% double-height units: tall windows, a mezzanine visible inside
- about 6% wide corner-style units with wraparound glass
- about 5% greenhouse units: glass full of plants, green glow at night
- about 4% empty or for-rent: bare walls, a "for rent" sign taped to the glass
- about 3% mid-renovation: plastic sheeting, a ladder, a bare bulb
- about 2% workshop units: a bench and tools visible through the window
Keep the sky streets at floors 11, 21 and 31.

3. WINDOW LIFE
- Blinds and curtains: Each window gets a style (roller blind, venetian, curtains, none). Each style has
  an open amount that drifts slowly with the in-game clock: more closed at night, a few closed during
  the day for sleepers. Keep the existing smooth clock-driven light blending; no popping.
- Night pattern: Lights come on in a staggered way at dusk and go off unevenly late at night. A few
  night owls stay on until morning.
- Window clutter: Taped kids' drawings, a cat or plant silhouette on the sill, fairy lights, a flag or
  poster. These are small decals from an atlas; about 30% of windows get one.

SWITCH
- Put everything new behind one URL switch: ?homes=0 gives the old wall exactly as now, so we can compare
  before/after and roll back without a new round.

PERFORMANCE
- All in the shader and textures; no new draw calls needed. Far LOD keeps a cheap area-averaged look, but
  it should hint at the new variety (warmer/cooler/TV-blue windows, some dark).
- Report draw calls, triangles and GPU ms on High and Ultra, before and after. It must hold frame rate.

OUTPUT (important, keeps your reply short)
- Return ONLY section 1, complete: from the "// 1. RIM-HOME WALL SHADER + GEOMETRY" banner block down to
  just before the "// 2. SECOND GLASS CANOPY" banner. I splice it back in. Put any new helpers, textures,
  constants and the ?homes switch inside it. Do not return the rest of the file.
- If you truly must change something outside section 1, give it as a short separate find/replace.
- Keep the existing comments and line layout; do not pack code onto fewer lines, and keep every GLSL
  #include / #define on its own line.

REFERENCE PICTURES
- Two screenshots are attached: the wall as it is now from the promenade, by day and by night. The night
  one shows the bottom shop floors as flat beige panes; leave those, they're a later round.

CHECKS
- Screenshots from the promenade looking up at the wall: day, dusk and night.
- One close-up of about 10 windows, to show the variety.
- Confirm no two neighbouring bays share the same room cell, light colour and blind combination.
