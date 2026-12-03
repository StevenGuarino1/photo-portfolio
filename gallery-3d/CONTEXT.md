# Full context for continuing Steven's photo portfolio work

This is everything relevant from the long Windows session, which built this gallery between September and October 2026. Read this and `HANDOFF.md` before doing anything.

## Who and what
- Steven Guarino is a photographer. The repo `stevenguarino1/photo-portfolio` is his portfolio site.
- The site is static, served by GitHub Pages straight from `main`: https://stevenguarino1.github.io/photo-portfolio/
- **Pushing to `main` publishes the live site. Never do it unless he explicitly says "push it".** Work on the `gallery-3d` branch.
- He usually works remotely (phone, or a Mac viewing the session), so he can't open localhost. Always publish to the claude.ai artifact and send screenshots.

## The two projects
1. **The flat site** (`index.html`, `js/photos.js`, `photos/`):
   - Dark theme; a justified grid with a 2/3/2/4/3 row pattern; fade-in on scroll.
   - On hover, a photo lifts only: it scales up a little, rises 14 px and gets a soft shadow. No tilt, glow, shine or border.
   - The lightbox morphs smoothly from the grid (View Transitions). Clicking the image closes it, and the close button is subtle.
   - These index.html changes are committed on `gallery-3d` but **not live**.
   - Still waiting on him: a one-line bio and an Instagram handle or email for an About/contact footer.
   - An older side experiment, `flash-lab.html`: a 2×2 cross-fading photo wall, an uncropped grid, and a viewer with EXIF in a tinted Poppins caption and a thumbnail reel. It was never pushed.
2. **The 3D walk-through gallery** (`gallery-3d/`): the main focus now.
   - Live artifact: https://claude.ai/artifact/HLzbGKaaYYVUqrkcbBJtKT
   - The version from before the big refinement pass: https://claude.ai/artifact/NzPe4oP1HSK8MyMibw4tCu

## Photo data
- `js/photos.js` defines a global `PHOTOS` array of 34 photos. Each entry has file, file2x, title, alt, category (Landscape, Night Sky, Wildlife, Close-Up, Aviation), dateTaken, width, height, aperture, shutter and iso.
- Thumbnails live in `photos/thumbs/<stem>-{480,800,1200}.jpg`, made by `tools/make_thumbs.py`.
- `build.py` reads `photos.js` and copies the 1200 px thumbnails into `out/img/` and the 1600 px originals into `out/full/`.
- Photos he cares about:
  - **Osprey** (`4`): the star of the Gallery.
  - **Lunch on the Wing** (`Cruise-6`): a gull carrying a slice of pizza; the laughing man points at it.
  - **Falling Stars** (`DSC06067`).

## 3D gallery: how it's built
- **Source** is in `gallery-3d/src/*`, joined in filename order by `build.py` into `out/index.html`.
  - three.js 0.165.0 loads from jsDelivr via an importmap.
  - The artifact's security policy only allows scripts from approved CDNs; images must be published alongside as files.
- **Publishing:** pass the artifact URL as `url`, `gallery-3d/out/index.html` as the file, `root` = `gallery-3d/out`, and every `img/*.jpg` and `full/*.jpg` in `files`. The images only need re-sending if they change.
- **Core** (`10-core.js`):
  - Each room is its own scene, placed so its entrance meets the end of its lobby vestibule. You see into a room only through its doorway: a stencil mark plus per-material clipping planes. Mist materials set `userData.noClip`.
  - Rooms build when you come near and unload when you're far away. Quality tiers are Low, Medium, High and Auto: Auto picks Low on phones, High on desktops.
  - Player: eye height 1.62 m, walking speed 2.5 m/s (5 with Shift), body radius 0.25. Moves are split into small steps so you can't pass through walls.
  - Collisions use wall line segments plus round blockers, in each room's own coordinates.
- **Interface:**
  - Title screen with "Enter gallery"; a home button and H for the lobby; mute; a settings menu (Esc or the gear) with a room list, quality, reduce motion (also M), volume and mouse sensitivity.
  - Settings are saved in localStorage under `steven-guarino-gallery`.
  - Photo card when you stand in front of a photo; F or a tap opens it full screen. Touch joystick on phones.
- **Photos** are always drawn unlit, unfogged and not tone-mapped, so they show true colour. Each room labels them in its own style: card, wood, tile, ad, film or brass.
- **Characters** (`20-people.js`):
  - Chunky RuneScape-style low-poly people with a joint hierarchy (rotation order ZXY) and wide upper bodies.
  - Poses are joint angles plus `lHand`/`rHand` targets solved by two-bone reach.
  - `bake()` merges each character's parts for performance.
- **Voices and sound** (`35-voices.js` plus each room's `sound`): everything is synthesized with Web Audio (formant-filter babble, laughs, crickets, wind, owl, pump hum and so on). Each room has its own sound bus that crossfades through the corridors, behind a master limiter. No recordings are used.

## Rooms
- **Lobby = a building on a cliff in nature** (loop from 2026-12-02, Steven: "a gorgeous piece of building set in nature... an art piece", no name on the wall, rooms reached through doorways, several levels, a vista, a skylight with the moon, adjustable weather and time, a night that feels "alive, a bit of a trip"). `30-lobby.js` (old hall kept in git history before d3ba9e2):
  - `TER` terrain: building shelf (pads), west cliff ~36 m down, then (2026-12-03, "put us higher") a steep mountainside with ledges falls ~330 m more to the valley lake (`TER.LAKE` = -420; mist heights follow it), east hill, ridged mountains 1.3-2.9 km out.
  - Far horizon (2026-12-03, `horizon` after the far mesh): a polar ring of land 3.5-42 km out with great snowy ranges 5-15 km off (biggest to the west), earth curve, haze by distance thinning with height. Drawn right after the sky (renderOrder -9), shrunk 16x toward the eye in the vertex shader so it fits the depth range, then `onAfterRender` clears depth so everything nearer paints over it. Not in the lake mirror (the shrink would put it under the clip plane). Near mesh (fine grid, sunk 0.3 under the pads) + far mesh; flat-shaded face colours; instanced pines/broadleaf/birch/far cones, rocks, grass, all swaying.
  - The hall (`LOBBY.half` 6, height 8, length 54) with clerestory glass, a glass ridge skylight over its whole length (moon high in the north so it shows through), glulam beams, wings with green roofs to x=+-12, glass foyer, a cantilevered deck over the cliff (spot `deck`), cliff fences, a 130 m walk circle. Photos and empty frames from `HANG` with brass picture lights. Doors to every room down both walls; main doors at the far end. MeshStandard + IBL (PMREM of the sky, redrawn when time/weather change) for the building, Lambert for land and trees; lobby scene tone-mapped ACES via `scene.userData.toneMapping` (photos stay unlit, not tone-mapped).
  - `31-world.js` `WX`: one sky shader (gradient, sun, moon, two star layers, Milky Way, fbm clouds, hue-cycling aurora, lightning flash), `LOOKS` by sun height, `sunAt(tod)`, `WEATHERS` clear/cloudy/rain/storm easing in, `sway()` wind in plants, rain streaks (roof test `dry()` in GLSL, DoubleSide), splashes, gale debris, lightning bolts + thunder (delayed by distance). Menu: Sky section (time slider, weather buttons); keys T / Shift+T (time), Y (weather), lobby only. Saved in settings.
  - `32-night.js` `NIGHT` night garden (2026-12-02): glowing mushrooms and bulb stalks that breathe and flare near you, a light wave rolling out from the hall every ~15 s, glowing moss + veins with rings round your feet, glowing lake shore + plankton, fireflies (sync near you, off in rain), spores (outside only). All scaled by `WX.U.glow` (night, less in storms).
  - Upper level (2026-12-02): a footbridge from the east hillside onto the east wing's green roof (boardwalk; eye level with the clerestory, you see into the hall), stairs up to the hall roof, a glass catwalk over the skylight ridge, stairs down to the west wing roof, a lookout cantilevered over the cliff (higher than the deck). Floors: `SURF` list, `floor(x, z, y)` picks the highest surface within 0.7 m of your feet (core passes `me.y`; spots can give `y`). Walls can be `[x0,z0,x1,z1,yLo,yHi]`; plain walls only block below `api.wallTop` (3.6 in the lobby). Doors and corridor fog ignore you above y 2.5. Spots `roof`, `lookout`, `catwalk`. Rail LED strips glow at night.
  - Lower level (2026-12-02): `LOWER` layout. A stair drops from the deck's north corner down the cliff to a terrace hung 6 m below (y -6), and a glass front opens into a long gallery cut into the rock under the west wing (photos from PHOTOS not used upstairs, empty frames, a warm ceiling wash). The land has a notch cut for it (`TER.height` clamps it; extra grid lines `TER.NOTCH_X/Z` keep its edges sharp). Plain walls block only between `wallBottom` -2.5 and `wallTop` 3.6; doors/corridor fog ignore you when |y| > 2.5. Ground counts as a floor candidate like the rest (`floor()` falls back to it). Spots `lower`, `terrace`.
  - Atmosphere (2026-12-02): night exterior uplight scallops + glowing clerestory (additive planes facing out, `washMat`/`lanternMat` with the lamps); valley mist (`WX.makeMist`, 4 noise sheets at y -73..-55, thickest at dawn and after rain); a flock of birds wheeling over the valley by day (`WX.makeBirds`, all GPU); shooting stars in the sky shader at night.
  - Rain on glass (2026-12-02): `WX.rainOnGlass(material)` on `M.glass` (not its clones): beads land and dry on the skylight, run down upright glass; lit by `WX.U.skyLight`; strength `WX.U.wet`.
  - Lake mirror (2026-12-02): `reflect()` in the lobby redraws the far things (near + far terrain, far trees, sky, mist) from a camera flipped under the water into a half-size HalfFloat target with an oblique clip, every frame the lake could be in view; the water blends it in by Fresnel with ripple wobble. Terrain meshes carry `userData.keep` so `mergeStatic` doesn't swap them out (that broke the mirror once). `api.refl` for tests.
  - Night sound (2026-12-02): crickets (3 panned voices, pulsed sine ~4.3-4.8 kHz) outdoors at night, soft glass chimes on a pentatonic scale with a valley echo (delay 0.41 s), and a chord when the light wave from the hall passes you. Checked with an analyser on `audio.master` (can't listen in tests).
  - Sky jellies (2026-12-02, `32-night.js`): ~18 glowing jellyfish drift over the valley and hill at night (instanced bells + 7 threads each, all motion in the vertex shader from a shared `jellyAt()` path; additive, Fresnel rim + 8 ribs; hidden when `U.glow` is 0).
  - Rill (2026-12-02, `30-lobby.js` Furniture): still pools of water down the hall's centre in dark stone kerbs (gaps to cross), slow-drifting normal map, faint cyan light moving in it after dark, warm LED line under the lips. Benches moved beside the pools facing the walls. Kerbs and benches block via ranged walls (y -0.5..2), not blockers, so they don't block the catwalk above.
  - Light shafts (2026-12-02): a BackSide box the size of the hall ray-marches (30 steps, 14 on low tiers, ordered dither) for light from the sun/moon through the skylight (striped by the roof beams) and, for low sun, through the clerestory on the sun's side. Plus ~2600 dust motes that glint only inside the beams. Kept faint on purpose: the white hall washes out strong haze (day factor capped at 0.03, night 0.007). Uniforms `shaftU` set after the sun block in update.
  - Butterflies (2026-12-02, `WX.makeButterflies` in 31-world.js): 220 instanced two-quad flutterers round the meadows outside the building (homes picked in 30-lobby.js), wing shape and markings drawn in the fragment shader, fast flap with glides. Day only; gone in rain, storm and strong wind.
  - Eaves (2026-12-02, `WX.makeEaves`): in rain, thin streams fall off every roof edge (curtains hung to `floor()` below, dashes in columns, leaning downwind). Built just before `update` because `floor()` needs `inBuilding`, defined late. Amount eases in and keeps running a little after the rain stops.
  - Puddles (2026-12-02, `WX.puddles(material)`): chained onBeforeCompile on M.paving and M.deck; noise patches fill as `U.wet` rises (darker, roughness 0.025 so they show the sky), with drop rings bending the normal. Dry as the rain stops.
  - Rainbow (2026-12-02, sky shader `rainbow` uniform): primary at 40.4-42.4 deg round the antisolar point plus a faint reversed secondary at 50-53.6, brighter sky inside. `rainMem` in the lobby decays over ~55 s after rain; shows when the rain has eased, the sun is up and cover is low. Best seen from the lookout in the morning (sun east, bow over the valley).
  - Swirling stars (2026-12-02, sky shader star block): the star/Milky Way lookup uses `sd`, the view dir turned slowly round a polar axis and twisted back and forth round three whirlpool centres (`rotAxis`), with faint two-armed spiral glows, a brightness wave rolling across, and star tints drifting through hues. The 'starry night painting' part of the trip.
  - Fire pit (2026-12-02, 30-lobby.js after the deck): stone bowl at (-12.2, 5) with coals, logs, 7 billboard flame tongues (procedural shader, lean in wind), 70 rising embers, a flickering PointLight; lit from dusk (`lampK`), dimmed in rain. Bench across it facing the view. `api.fire` {x,z,k} drives a roar + random crackle pops in sound().
  - Lower gallery polish (2026-12-02): the far (z1) end is raw faceted cliff rock (displaced plane, vertex colours, bulges up to ~0.9 m in, extra ranged wall at z1-0.75); timber slat ceiling (battens every 0.26 m); the ceiling light is now a slim linear strip hung below the slats. Perf check: ~1 ms CPU a frame in all key views, nothing to fix.
  - Lantern boat (2026-12-02, `dock` in 30-lobby.js, before FIRE): a red rowboat at anchor on the lake (~430 m out), bobbing and swinging; a lantern on a pole lights at dusk (fog-free additive sprite, renderOrder 10 so the lake doesn't paint over it), in `refl.keep` so it mirrors. Placed by a line-of-sight search from the lookout that leaves 16 m for the trees below the cliff; the near shore is hidden behind the forested hill, so a dock there was dropped.
  - Tests: `__app.cam = {x,y,z,yaw,pitch}` overrides the camera, `__app.WX`; `crowd-lab/h.js` gives `view(spot)`, `aerial(x,y,z,tx,ty,tz)`, `sky(tod, weather)`.
  - GLSL gotchas hit here: reversed `smoothstep(hi, lo, x)` is undefined (use `1.0 - smoothstep(lo, hi, x)`); instanced quads need DoubleSide; when chaining onBeforeCompile with `sway()`, put extra functions right before `void main()` (uTime is declared by sway).
- **Gallery** (with the Globe Room behind it):
  - The Osprey has a crowd of 13 around it in an arc that keeps the photo visible. A laughing man in a yellow shirt points at the gull photo.
  - There's a bench at the best view, track lights, and light pools painted on the walls.
  - The Globe Room has a big globe of photos in rings (14 round the middle, then 5 rings each side, never fewer than 4 to a ring) plus small bouncing globes.
- **Moor** (`50-moor.js`): a lone doorframe in a broken fence; moonlit and dark, with dead trees, mist, fireflies, bats, a shooting star, standing stones with a lantern, and seven night photos floating in the air.
- **Pool** (`60-pool.js`): a big drained pool (22 × 10 m) lying lengthways toward an eerily distant house with one lit window. A dim blue lamp in the deep end; photos set into the tile. Rain starts after about a minute (or at the deep end) and slowly fills the pool; R or the button drains it. Gate lamp, lounge chair, a pool ring in the deep end, and leaves blowing in gusts.
- **Hawk Watch:** a golden-hour ridge with layered valley ridges and a river. Raptors circle, with an occasional eye-level fly-by. Grass bends in gusts, there's a snapping flag, and bird photos stand on posts and a board.
- **Night Train** (`80-subway.js`):
  - Five cars on a smoothly curving track: `bendAt(t) = 0.1 sin(0.25t) + 0.03 sin(0.61t+1)`, about 25 seconds per left-right cycle.
    - The bends are fixed in the track (curvature at `s` ahead = `bendAt(t + s/SPEED)/L`), so curves stream past; the old version re-bent the whole track at once and the rails out the window slid sideways.
    - Speed is calculated, not guessed: tightest radius 120 m and a 1.0 m/s² sideways comfort limit (unbanked line) give √120 = 10.95 m/s. He asked for it to be calculated.
    - He disliked sudden snapping turns, and he disliked the earlier slow version that only got going after you walked in.
    - Cars, gangways, walls and riders update every frame, and you're carried with your car.
  - Interior: a realistic but grimy pass with molded bucket seats, brushed steel, scratched windows, a stained floor, litter, light panels with dead bugs, and an amber LED sign.
  - Outside: an elevated line at night ("Gotham"). Viaduct posts with lamps sweep past; city layers at near, mid, downtown and skyline distance for parallax, on an 80 m street grid. Cars (head and tail lights) run the avenues, cross streets and an elevated freeway. Floodlit crowns, spires, aircraft beacons, four searchlights, a horizon glow, an airliner.
  - Sound: rumble, wheel roar, soft motor hum, clacks timed from 39 ft rails and real truck/axle spacing. He hated a whine (an old 3.1 kHz squeal), so no steady high tones.
  - Possible issue: the city layers move in a straight line while the train bends.
  - Riders: asleep, reading, holding a strap, looking up.
- **Nature Train** (`85-naturetrain.js`; the most recent work): behind the north-west door. Five wooden coaches you enter from the back, so the doorway looks straight down the aisle.
  - Same curving-track model as the Night Train, but the coach you enter is the rear one. Speed calculated the same way: radius 141 m gives 11.87 m/s.
  - Inside: plank floor and jute runner, panelled wainscot, arched board roof with ribs, brass lamps, facing slatted or cane benches, brass luggage racks with trailing vines, ferns and big-leaved plants in terracotta, moss, windows dropped open, a dog. Landscape, Wildlife and Close-Up photos framed in wood in the vestibules.
  - Outside, golden hour. Near things (ballast, sleepers, rails, telegraph poles and sagging wires, trees, grass, deer) are placed along the track so they follow the bends. Further out the land is in world coordinates (forest band, a winding river, hills, snowy mountains, sky and sun) and the train's integrated heading and position carry you through it, so the view swings as it turns.
  - Sound: wind through the windows, leaves, birdsong phrases, a wood pigeon, creaks, clacks timed from the speed.
- **The Gathering** (`58-gathering.js`; his idea, the first "worship" room): a stone lookout high on a cliff above a basin at dusk. About 1,500 primitive figures (instanced, one merged shape per pose): kneelers bowing nearest the picture, standing worshippers with raised arms, dancers circling a dozen bonfires, a few pairs fighting with clubs. Across the basin a 46 m photo hangs from a timber frame with braziers; it changes every 45 s with a crossfade, and a wave of raised arms rolls back through the crowd with a roar. Drums, a low chant, a murmur that hushes on each change. He said keep it simple until he settles on a style; other worship ideas he liked the sound of: a cathedral, a queue for one photo, a pilgrimage, a monolith, a lantern lake, colossi.
- **Apartments** (`55-apartments.js`): an abandoned apartment block, basic box shapes so far. Five walkable floors with the same plan (two long corridors joined at the ends and the middle, 40 flats a floor, about a third of the doors open per floor, picked at random per floor) and a switchback stairwell east of the corridors, drawn 9 floors down and 13 up so the well seems endless; gates stop you below the ground floor and above the top. Couches, mattresses, tables, fallen chairs, rubbish, exit signs pointing every which way, dead corridor lights, thick dark fog, huge facades of the rest of the block outside the windows. Like the Lighthouse it tracks which floor you're on (`AP_STATE`).
- **Lighthouse** (`65-lighthouse.js`): a stone lighthouse on a headland in a storm at night.
  - Foot of the tower: whitewashed stone, an easel photo, barrels, an oilskin coat by the door. Stone steps spiral five turns up the wall (3.2 m a turn) round an open well, with an iron-and-brass railing, a rope along the wall, oil lamps, splayed rain-streaked windows, puddles and cobwebs. Photos all the way up: shore at the foot, sea and birds on the stair, night skies at the top (Falling Stars biggest).
  - At the top: a landing over the well with the keeper writing the log at his desk, a stove; a steep wooden stair up through a hatch to the lamp room: an eight-panel lens (two bullseyes) turning every 40 s on a fluted pedestal, diagonal glazing, a domed roof. A door leads out to the gallery.
  - Outside: storm swells with streaky foam (a shader on a bunched grid, ripples from a normal map), white water round the rocks, spray bursts, rain that never falls inside the tower, lightning with thunder delayed by distance, two light-shaft beams with spotlights, a ship's lights far out, the keeper's cottage.
  - Heights: the engine's floor height only depends on where you stand, so the room keeps a state (`LH_STATE`: ground, stair with an unwrapped angle, landing, top) and changes its walls with it. Teleport spots are getters that tell it where you land.
  - Sound: the storm through a filter that opens as you climb and go outside; wave booms, thunder, drips with a stone echo, the lens clockwork ticking, a distant ship's horn. No steady high tones.
- **Outside** (`75-outside.js`, 2026-11-30; his "main doorway outside, very central to the experience"): the hall's far wall has a wide double doorway (`MAIN_DOOR` / `MAIN` in `10-core.js`, a slot with no vestibule) whose leaves swing into the hall when you're within 8 m. Outside is late afternoon: a two-lane road (`roadX`/`roadY`, sines, never too tight) winding away along +z forever, hills from value-noise fbm rising away from it, ridged-noise mountains from ~110 m off the road, pines and broadleaves (instanced per 64 m square), white marker posts with amber reflectors. Land is built in 64 m squares round you (radius 2/3/4 by tier, a couple per frame) plus one coarse "horizon sheet" out to 2.8 km that is sunk 40 m under the near squares and 6 m everywhere else. The building's outside is a dark concrete block with "Steven Guarino" over the door and two lamps. Sound: wind with gusts, tree rustle, bird chirps. Tested: 120 fps on high, 2.4 km walk with no holes, worst frame 10 ms. Not yet tested on a phone.
  - **Road rebuilt for driving + the truck** (2026-11-30, his "make it wider... a vehicle, very big but very fast, a real vehicle... momentum and weight... satisfying at high speed, not hard to control"). The road is now laid out by its heading `h(z)` (two sine swings); `roadX` is that heading summed into a growing 1 m table, `roadS` the distance along it (the paint joins up), `kappa` the curvature. Bends checked over 60 km: tightest ~400 m radius (290 m once by the door), so 160 km/h pulls at most ~4.9 m/s². 14.4 m wide: two 3.6 m lanes, hard shoulders with rumble strips, gravel; banked up to 5% (`bank`, also in `height`); W-beam guardrails on the outside of bends tighter than 900 m (`rail`). Distances from the road are square across it (`across`). Land is also built in a 3-square strip along the road ahead (`CORR`), and the horizon sheet is worked out a few rows a frame, so at speed there's no stutter (measured worst 7.8 ms of land work in a frame at 160 km/h).
  - **The truck** (`76-truck.js`): an FIA European Truck Racing-class tractor unit (5,300 kg, ~1,100 hp taken as 820 kW, 160 km/h limiter), no badges, race number 7. Physics: traction-limited then power-limited drive, drag, rolling resistance by surface, grade, 8 auto gears with a shift cut, brakes, reverse. Steering asks for a curvature capped by tyre grip at that speed (can't spin), answers with a speed-dependent lag; on the road it follows the bend and, hands off, lines up and eases back off the gravel. Bumps off the building and trees, scrapes along rails. Chase camera with heading lag and acceleration-breathing distance, FOV widening with speed; V or a tap switches to the driver's seat. Core hooks for this: a room's `drive(dt, input)` takes the controls and `view()` places the camera (`10-core.js`); Space = brake. F / the Drive button gets in and out (out only once stopped). Speedometer bottom centre. Sound: diesel at the firing rate with harmonics, turbo whoosh and sigh, shift clunks, air brakes, tyre roar, wind, gravel, rail scrape. Measured: 0-100 5.2 s, 0-160 10.9 s; hands off flat out for 2.5 km stayed within 1.5 m of centre.
  - **Rockets** (his ask): hold Shift (`input.boost`, core maps the "run" key) or the touch Boost button. Pods slide out of the bodywork behind the cab and fire: 48 kN past the limiter to 250 km/h, 5 s tank, refills in 10; flames, glow light, smoke puffs, roar. Above 160 the grip rises to 1.6× (downforce) so ~400 m bends still hold at 250. Fuel bar under the speedometer.
  - **Horizon sheet on a fixed world grid** (snapped `ox`/`oz`): before, it was centred on your square so every rebuild sampled the mountains at shifted points and they visibly reshaped while driving. Now 7.6 km across, fog to 3.7 km, camera far plane 4.2 km.
- **The entrance wall** (`95-site.js` + `96-dash.js`): the site's window and an "Overnight desk" screen (pictures of his dashboard's public AI news and Earth tabs only, from `dash_snap.py`) share the wall as a centred pair, same height, as big as the wall allows. The game now starts outside, just out of the main doors with the truck on the forecourt (99-boot.js, Steven 2026-11-30; before that the lobby, before that the lighthouse gallery). Opened from the site (EMBED) it still waits in the lobby by the window.
- **Drive-in:** a giant weathered screen running a slideshow of landscape photos every 12 seconds with flicker and grain. Projector beam with dust and moths, booth and snack bar, a half-lit marquee, speaker poles, fog and fireflies. An old car with two people on the hood.

- **Step back from the site** (`95-site.js` plus a block at the end of the root `index.html`; pass 1 done): on the flat site, holding S for 0.65 s (or the "step inside" link in the footer) loads the gallery in an iframe with `?from=site`, sends it a snapshot of the screen (visible photo rects and URLs, header/footer text with fonts), and the gallery paints that onto a window on the lobby's entrance wall. The camera starts exactly where the window fills the screen, the page fades to the iframe, then the camera eases back into the hall. Walk up to the window and press E (or "Back to the site") to glide back in and hand back. Preview artifact with both sites: https://claude.ai/artifact/8XygPFzG71m9A7yMzVKcUA. Pass 2 (not done): fix an ~8 px offset at the hand-off, phone long-press, loading feedback.

- **Photos only where they're the point** (his call): photos stay in the Gallery (Osprey room and Globe Room), the Gathering, the Drive-in screen and the Moor's floating photos. Back in the lobby since 2026-12-02 (building version: photos + empty frames, his ask). Removed from the Lighthouse, Hawk Watch, Nature Train, Night Train (adverts only now), Pool and Apartments; their photo code is left in place with empty lists.

## His taste and how to work with him
- He's casual and types fast with typos. Change of direction mid-task is normal: fold it in and keep going.
- He wants things to look good and feel alive; "a sense of distance" and atmosphere matter to him.
- He dislikes:
  - effects over photos (shine, glare, refraction);
  - rounded or blurred photo edges;
  - generic layouts;
  - sudden, unrealistic motion;
  - things that look too clean or new.
- For subjective choices, show options side by side in plain language.
- Keep replies plain and short, and always tell him what you actually checked versus what you're assuming.
- He doesn't want much rigour on small changes ("no need to be too rigorous").

## Testing
- `python3 gallery-3d/build.py --test` writes `crowd-lab/v2/` with `window.__app` hooks. Serve the repo root with `python3 -m http.server 8000`.
- `cdp.py` is a small headless-Chrome driver with no dependencies. `ui_test.py` (desktop plus emulated phone touch), `collide_test.py`, `perf_after.py` and `sound_test.py` use it. The Chrome path is auto-detected.
- In a claude.ai cloud session: jsDelivr is blocked for the headless browser, so `npm pack three@0.165.0`, unpack it as `crowd-lab/three` and point the importmap in `crowd-lab/v2/index.html` at `/crowd-lab/three/` (test copy only). Point `cdp.CHROME` at `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` through a wrapper that adds `--no-sandbox`, use `Page(..., gpu=False)`, and set `NO_PROXY=127.0.0.1,localhost`. Delete `crowd-lab/` before committing.

## Ideas not done yet
- Nature Train: trestle bridges, tunnels, light shafts through the trees.
- Lighthouse: the Pool needs a new home if he wants it back (a second hall, or another door).
- Use real CC0 ambient recordings instead of synthesized sound.
- Captions for photos (each card already has an empty caption field, filled from photos.js).
- A nightclub room with dancing rigged characters.
- A "Walk the gallery" link on the real site.
- Make the characters match the more realistic train interior.
- Keep the city aligned with the train through bends.
