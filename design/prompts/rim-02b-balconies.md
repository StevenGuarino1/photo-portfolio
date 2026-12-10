You are working on gallery-3d/src/33r-rim.js (Three.js, WebGL2), the RIM of "Sky City": a ring-shaped
wall of homes under a glass dome, with a promenade at its base. Fins 2-32 were removed (only the airlock fin
at angle 0 stays; the glass lift cores at each old fin position stay). Last round (A) put rooms behind the
windows, behind the ?homes=0 switch.

THIS ROUND (B of 2) is the balconies, people, calm motion and the bits between homes: the near balcony
column ("Deterministic hash for near balcony column" and on). The balcony skip around the old fin positions
can shrink to just clear the lift cores. Do NOT change the window/room shader from round A, the dome, the
promenade or the shops.

THE GUIDING IDEA
This game is told through visual storytelling. Every home should look like someone lives there, and a
player who stops and looks should be able to read little stories in the windows and on the balconies.
Variety and density of life matter more than polish. Nothing should look copy-pasted from 20 m away.

Readability rule: keep all the detail, and make sure the overall shape reads. Up close, the more detail the
better; do NOT strip detail out. From the promenade (~30 m) each kit's big shape and key object must still
tell you what it is. Get there with silhouette, contrast and lighting, not by removing small stuff.

4. BALCONIES THAT TELL STORIES (near column, instanced)
Each balcony gets one "kit" chosen by hash. Build the kits from instanced parts, as
detailed as the budget allows. The theme is RECREATION: what people do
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

SWITCH
- Put everything new behind one URL switch: ?balc=0 gives the balconies exactly as now.

PERFORMANCE
- Everything instanced or done in the shader. Balcony kits only on the near/mid group.
- Report draw calls, triangles and GPU ms on High and Ultra, before and after. It must hold frame rate.

OUTPUT (important, keeps your reply short)
- Return ONLY the balcony section, complete: from the line "// Deterministic hash for near balcony column"
  down to just before the "PER-FRAME UPDATE" banner. I splice it back in. Put new kits, people, the breeze
  uniform, the calm control and the ?balc switch inside it.
- If the per-frame update must change (for example to drive the breeze), give that as a short separate
  find/replace on the PER-FRAME UPDATE section. Nothing else outside the balcony section.
- Section 1 (the wall/room shader, about 2,000 lines) is left out of the paste below to keep it short; it is
  unchanged this round. Keep the existing comments and line layout; do not pack code onto fewer lines, and
  keep every GLSL #include / #define on its own line.

REFERENCE PICTURE
- Attached: the wall as it is now, old wall on the left, the new rooms on the right, day and night.

CHECKS
- Screenshots from the promenade looking up and along the curve: day, dusk and night.
- One close-up of about 10 balconies, to show the variety.
- Confirm no two neighbouring balconies share the same kit.
