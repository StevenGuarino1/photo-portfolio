Round 26: the landscape of the bigger Sky City (test page only, no buildings yet)

CONTEXT
Sky City is a floating city under a glass dome, high above a ruined Earth (three.js, browser). Story: Earth
went to waste; the dome is a refuge and a memory of today's cities. The top of the dome is where the wealthy
live: relaxed, secure, private, a real-city feel, NOT crammed. We are redesigning it ("City v2"), and the first
step is the land itself.

Today the city has radius 1,500 m (3 km across) and a glass hemisphere dome of the same radius. We are making
it 2.5x wider: radius R = 3,750 m (7.5 km across, ~6x the area), dome = hemisphere of radius R. The excerpt at
the bottom is today's terrain code (landmarks, district ring, rim, height function Hbase). Use it as reference
for what exists and where; do NOT just multiply it by 2.5. The new land should be designed, as described below.

WHAT I WANT: two NEW whole files, nothing else
1. sky-terrain.js - pure data, no three.js, no DOM. Plain script that sets window.SkyTerrain (no import/export).
   SkyTerrain.make({ R: 3750, seed: 1 }) returns:
   - height(u, v): metres, smooth and deterministic. u, v = metres from the city centre (+u toward the Gate).
   - zone(u, v): one of "core", "city", "forest", "lake", "park", "flat", "well", "rim", "outside".
   - forestDensity(u, v): 0..1 (for tree placement).
   - waterLevel: lake surface height.
   - landmarks: array of { id, name, u, v, r } (core plaza, Sky Well, the divot, the lake, the flat section, the
     gate, plus anything you add).
   - viewpoints: 6 named camera spots { id, name, pos: [u, y, v], look: [u, y, v] }: core, wellBalcony, valley,
     flat, divot, farRim.
   - stats(): samples the disc and returns the % of area per zone, min/max height and the steepest slope
     outside the Sky Well walls and rim.
   This file will later replace the city's terrain, so keep it clean, commented and self-contained.
2. landscape-lab.html - a standalone test page that uses sky-terrain.js (load it with <script src>), three.js
   0.187.0 from a CDN through an importmap. It lets me fly around the new land to judge it.

THE LAND (design)
- Core: a broad, mostly level plateau in the centre (about 1,500-1,700 m radius) for a mega-city core of huge
  blue glass skyscrapers. Leave a round central plaza (~250 m radius) empty: a landmark will go there later.
- Hills: today's hills are only 40-64 m and read as bumps. Make them bigger and more dramatic (ridges of about
  120-250 m), and CONTINUOUS with valleys between them: ridges and valleys that flow, not isolated domes.
  Ridges must stay low enough that the core towers are visible from every valley (sightlines: from anywhere
  you should see something cool in the distance).
- Forest valleys: 30-40% of the total area is forest, lake and parks. Forest fills the valley floors and the
  lower slopes, so the city sits on the ridges and the plateau and the green reads clearly from far away.
- One lake: a clear lake in one valley (its surface flat at waterLevel), shores that blend into the land.
- ONE flat section: keep one big, clearly flat area (slope under 2%), on the Gate side like today.
- The divot: keep the sunken bowl that today sits near the old industrial district (BOWL in the excerpt),
  same side of the city, scaled up so it is still a noticeable dip.
- Sky Well: keep it. Today it is an organic hole in the floor (WELL / wellR in the excerpt, r ~260 m). Scale it
  so it is ~650 m across the mouth, same organic outline style, same side of the city. Its walls drop steeply
  into the depth (show at least ~300 m of wall below the floor), stepped into 6-10 terraces (future cliff
  villas, Amalfi / Santorini style). It is the one place steep cliffs are allowed.
- Rim: keep a raised rim ring at the edge like today (RIM / hR in the excerpt), scaled to the new size.
- Remove the old district split (Engine Works, Harbour, etc.); the "city" zone is just buildable land for now.

THE TEST PAGE
- Fly camera: click to lock the mouse; WASD move, mouse look, Q / E down / up, Shift = fast (fast enough to
  cross 7.5 km in ~30 s), Esc unlocks.
- Keys 1-6 jump to the 6 viewpoints. Show the name on screen.
- Z toggles zone colours (core, city, forest, lake, park, flat, well, rim in clearly different colours) vs the
  natural look (grass, rock on steep slopes, darker forest floor, water).
- Trees: one InstancedMesh of simple low-poly trees following forestDensity (aim for the forest to look dense
  from 1-2 km away; thin them with distance or use a cheap far version).
- B toggles placeholder buildings: instanced boxes in the "city" zone at roughly 25,000-35,000 total, 2-8
  floors; and in the "core" tall blue glass boxes 150-900 m tall, tallest in the middle. Just for scale.
- O toggles a red ring on the ground showing today's city size (radius 1,500 m), for comparison.
- Dome: faint glass hemisphere of radius R with a few thin meridian ribs and a crown ring; light haze so the
  far wall softens.
- Simple sky (darkish blue, the city floats at ~18 km), one sun, soft shadows are optional.
- HUD (small, bottom left): fps, worst frame time in the last 5 s, count of frames over 50 ms since load,
  triangles, draw calls, current zone and height under the camera, and the stats() zone percentages.

ACCEPTANCE (I will check all of these)
1. Both files load with no console errors.
2. After the first 3 s, flying at full speed across the whole city at noon, no frame over 50 ms (on a
   desktop GPU), and the page holds 60 fps with buildings on.
3. Draw calls under 40 with everything on.
4. stats(): forest + lake + park = 30-40% of the disc; flat section slope under 2%; no slope steeper than
   ~35 degrees outside the Sky Well walls and the rim.
5. From each of the 6 viewpoints the core towers can be seen.
6. height() and zone() are pure and deterministic (same input = same output, no randomness at call time).

OUTPUT: the two whole files, each in its own code block with its filename above it. Then a SHORT list
(max 10 lines) of the design choices you made (where the lake, ridges, flat section and divot ended up).

---- EXCERPT: today's terrain (reference) ----
