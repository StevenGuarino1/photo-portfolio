You are working on gallery-3d/src/33r-rim.js (Three.js, WebGL2), the RIM of "Sky City": a ring-shaped
wall of homes under a glass dome, with a promenade at its base. Fins 2-32 were removed (only the airlock fin at
angle 0 stays; the lift cores at each old fin position stay). This round is ONLY the wall of homes: the
shader in section 1 ("RIM-HOME WALL SHADER") and the near balcony column (~line 1549 on). The balcony
skip around old fin positions can shrink to just clear the lift cores. Keep the "(Claude 12-09) kill
the night white wall" lines in the wall emissive: they stop the windows blowing out to white up close. Do not touch the dome, the promenade deck or the shop
interiors (the bottom 3 floors stay as shop shells).

THE GUIDING IDEA
This game is told through visual storytelling. Every home should look like someone lives there, and a
player who stops and looks should be able to read little stories in the windows and on the balconies.
Variety and density of life matter more than polish. Nothing should look copy-pasted from 20 m away.

1. REAL ROOMS BEHIND THE GLASS
- Replace the "dark recessed glass" windows with interior-mapped rooms. REUSE the crown kit
  (crown-lab/crown-kit.js): its interior-mapped glass, uRoomSize, and the 8-cell furniture silhouette
  atlas. Import from it; do not copy it.
- Add 8 new home-specific atlas cells:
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

4. BALCONIES THAT TELL STORIES (near column, instanced)
Each balcony gets one "kit" chosen by hash. Build the kits from instanced parts, as
detailed as the budget allows. Follow the readability rule above. The theme is RECREATION: what people do
with their free time.

Hangout
- bistro table, two chairs, string lights
- hammock
- hot tub / soaking tub with steam
- daybed with cushions and an outdoor TV

Food
- grill and cooler
- pizza oven
- herb and tomato planters with a watering can

Hobbies
- easel with a canvas
- telescope pointed at the dome
- drum kit or keyboard
- DJ decks with a speaker
- model rocket / drone workbench
- fishing rods and tackle box
- surfboard / snowboard rack (VR sports fans)
- big VR headset rig on a lounge chair

Fitness
- workout mat and weights
- punching bag
- yoga mat with a plant wall
- climbing hangboard
- bike on a turbo trainer

Pets
- dog balcony: a dog bed, water bowl and a dog. Some lying, some standing at the rail
  watching the street.
- cat on the railing, with a cat tree
- bird cage
- fish tank glowing on a shelf

Family
- kid's stuff: a scooter, a paddling pool, chalk drawings
- a little tent fort

Life admin
- laundry line, clothes swaying in the breeze
- bikes and a tool box
- storage junk: boxes and an old chair

Party
- banners and balloons, with a speaker

Plants
- plant overflow / hanging pots
- bonsai shelf

Empty
- keep about 15% of balconies empty so it breathes

PEOPLE ON BALCONIES
- Use the crowd/figure kit if the project has one; otherwise low-poly silhouettes. Figures stand at the
  rail, sit, lounge or use the kit: grilling, painting, lifting, petting the dog.
- Their share follows the in-game clock: about 3% in the morning, 8% in the afternoon, and up to 15% in
  the evening. It's always nice weather in the dome, so evenings are busy.
- Keep the share as a single setting that's easy to change.

5. CALM MOTION EVERYWHERE
Wherever you look on the wall, something should be gently moving, at a different speed from its
neighbours. Slow and calming, never jittery. Build this as a shared system that later prop rounds reuse.
- One shared "breeze" uniform: slow drifting direction and strength, plus a little gusting. Every soft
  thing reads from it, so the motion feels like one connected world.
- Three speed tiers, mixed on purpose:
  - Slow (5-20 s cycles): curtains breathing at open windows, a hammock swinging, laundry billowing,
    banners, a dog's chest rising as it sleeps, hot-tub steam drifting up.
  - Medium (1-5 s): leaves and hanging plants swaying, string lights swinging, wind chimes and spinning
    mobiles, a ceiling fan turning inside some rooms, a cat's tail, a person shifting their weight.
  - Small and quick, used sparingly: TV light changing, fish-tank shimmer, a pinwheel, birds hopping on
    a rail.
- Give every instance its own random phase and speed (from its hash), so nothing moves in sync.
- Do it all in the vertex shader (sway weighted by height or a vertex mask), so it costs almost nothing.
  Stop the motion beyond mid distance.
- Expose a single "calm" control that scales overall motion, so we can tune the mood.

6. BETWEEN THE HOMES
- Small pipes, vents and AC units between the bays.
- Shared external stairs or ladders linking a few balconies.
- The glass lift cores at the old fin positions get a lit lobby window per sky street.

PERFORMANCE
- Everything instanced or done in the shader. Far LOD keeps the cheap area-averaged look; balcony kits
  only on the near/mid group.
- Report draw calls, triangles and GPU ms on High and Ultra, before and after. It must hold frame rate.

SWITCH
- Put everything new behind one URL switch, ?homes=0 = the old wall exactly as now, so we can compare
  before/after and roll back a piece without a new round.

OUTPUT
- crown-lab/crown-kit.js is included for reference: import from it, and return it only if you had to
  change it. Return the complete 33r-rim.js.

CHECKS
- Screenshots from the promenade looking up and along the curve: day, dusk and night.
- One close-up of about 10 balconies, to show the variety.
- Confirm no two neighbouring bays share the same room cell, kit and blind combination.
